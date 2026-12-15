import os
from contextlib import asynccontextmanager
from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from typing import Annotated, Literal
from uuid import uuid4

import jwt
from alembic import command
from alembic.config import Config
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pwdlib import PasswordHash
from pydantic import ConfigDict, EmailStr
from sqlalchemy import Engine
from sqlmodel import Field, Relationship, Session, SQLModel, and_, create_engine, func, select

# ========= Los modelos ========


# 20: un usuario. La contraseña NUNCA se guarda: solo su hash (lección 20.2)
class Usuario(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    correo: str = Field(max_length=120, unique=True, index=True)
    contrasena_hash: str = Field(max_length=200)


# 20: lo que llega al crear una cuenta
class NuevoUsuario(SQLModel):
    correo: EmailStr = Field(max_length=120)
    contrasena: str = Field(min_length=8, max_length=100)


# 20: lo que la API enseña de un usuario (sin el hash)
class UsuarioPublico(SQLModel):
    id: str
    correo: str


# Lo que el Hub manda para crear un pendiente (no es tabla: solo valida)
class NuevoPendiente(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    texto: str = Field(min_length=1, max_length=120)


# Lo que el Hub manda para cambiar uno: todo es opcional
class CambiosPendiente(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    texto: str | None = Field(default=None, min_length=1, max_length=120)
    hecho: bool | None = None


# table=True: además de modelo, es una TABLA de la base de datos
class Pendiente(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    texto: str = Field(max_length=120)
    hecho: bool = False
    creado: str = Field(default_factory=lambda: date.today().isoformat())
    # 20: de quién es. foreign_key: tiene que ser el id de un usuario que exista
    usuario_id: str | None = Field(default=None, foreign_key="usuario.id", index=True)


# 19: los gastos. Las mismas categorías que en tu Angular (gasto.ts)
Categoria = Literal[
    "comida", "transporte", "casa", "servicios", "salud", "diversion", "otros"
]


# Lo que el Hub manda para crear o cambiar un gasto (valida, no es tabla)
class NuevoGasto(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    concepto: str = Field(min_length=1, max_length=60)
    monto: float = Field(gt=0)
    categoria: Categoria
    fecha: date  # llega como "2026-12-07"; si no es una fecha de verdad, 422
    nota: str | None = Field(default=None, max_length=200)  # 19·E2: opcional


class Gasto(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    concepto: str = Field(max_length=60)
    monto: float
    categoria: str = Field(max_length=20)
    fecha: date
    nota: str | None = Field(default=None, max_length=200)
    usuario_id: str | None = Field(
        default=None, foreign_key="usuario.id", index=True
    )  # 20


# ====== La base de datos ======
# 18: en tu Mac, el archivo pendientes.db. En internet, Postgres (Neon): su dirección llega
# en la variable de entorno DATABASE_URL. Trae la contraseña: nunca va en el código ni en GitHub
def url_base_de_datos() -> str:
    url = os.environ.get("DATABASE_URL", "sqlite:///pendientes.db")
    # Algunos servicios la dan como postgres://, pero SQLAlchemy solo entiende postgresql://
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)
    return url


URL_BD = url_base_de_datos()
if URL_BD.startswith("sqlite"):
    # check_same_thread=False: FastAPI puede usar varios hilos (solo SQLite lo necesita)
    engine = create_engine(URL_BD, connect_args={"check_same_thread": False})
else:
    # pool_pre_ping: antes de usar una conexión, revisa que siga viva (Neon se duerme si no la usas)
    engine = create_engine(URL_BD, pool_pre_ping=True)


# Una sesión por petición: se abre al llegar y se cierra al responder
def get_session():
    with Session(engine) as session:
        yield session


# "Dame una sesión": cualquier ruta que pida SessionDep la recibe sola
SessionDep = Annotated[Session, Depends(get_session)]


# 19: aplica las migraciones que falten (las de la carpeta migraciones), en orden.
# En tu Mac, a tu pendientes.db; en FastAPI Cloud, a Neon. Las que ya se aplicaron no se repiten
def migrar(motor: Engine = engine) -> None:
    config = Config(Path(__file__).parent / "alembic.ini")
    with motor.begin() as conexion:
        config.attributes["conexion"] = conexion
        command.upgrade(config, "head")


# Lo que corre una vez, al arrancar la API: deja la base de datos al día
@asynccontextmanager
async def lifespan(app: FastAPI):
    migrar()
    yield


app = FastAPI(title="API de mi Hub", lifespan=lifespan)


# 16·E4: las direcciones que pueden usar la API salen de la variable de entorno ORIGENES,
# separadas por comas. Si no existe, solo tu Hub en localhost:4200
def origenes_permitidos() -> list[str]:
    return os.environ.get("ORIGENES", "http://localhost:4200").split(",")


# CORS: deja que tu Hub (otra dirección: localhost:4200) le hable a la API
app.add_middleware(
    CORSMiddleware,
    allow_origins=origenes_permitidos(),
    allow_methods=["*"],
    allow_headers=["*"],
)

# ======== 20: Sesiones (contraseñas y tokens) ========

# La clave con la que la API firma los tokens. En FastAPI Cloud es un secreto;
# en tu Mac y en las pruebas, una de mentiras
CLAVE_SECRETA = os.environ.get(
    "CLAVE_SECRETA", "solo-para-desarrollo-nunca-en-internet"
)
if "DATABASE_URL" in os.environ and "CLAVE_SECRETA" not in os.environ:
    # En internet, sin clave de verdad cualquiera podría fabricar tokens: mejor no arrancar
    raise RuntimeError("Falta la variable de entorno CLAVE_SECRETA")
ALGORITMO = "HS256"
DURACION_TOKEN = timedelta(days=7)

hasher = (
    PasswordHash.recommended()
)  # Argon2: lento a propósito, para que adivinar cueste mucho
HASH_DE_MENTIRA = hasher.hash("contrasena-de-mentira")
oauth2 = OAuth2PasswordBearer(
    tokenUrl="token"
)  # el token llega en "Authorization: Bearer ..."


def crear_token(usuario_id: str) -> str:
    vence = datetime.now(UTC) + DURACION_TOKEN
    return jwt.encode(
        {"sub": usuario_id, "exp": vence}, CLAVE_SECRETA, algorithm=ALGORITMO
    )


# La dependencia que protege una ruta: si el token no sirve, 401 y la ruta ni corre
def usuario_actual(
    token: Annotated[str, Depends(oauth2)], session: SessionDep
) -> Usuario:
    no_autorizado = HTTPException(
        status_code=401,
        detail="Necesitas iniciar sesión",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        # decode revisa la firma y que no haya vencido
        usuario_id = jwt.decode(token, CLAVE_SECRETA, algorithms=[ALGORITMO])["sub"]
    except (jwt.InvalidTokenError, KeyError):
        raise no_autorizado
    usuario = session.get(Usuario, usuario_id)
    if usuario is None:
        raise no_autorizado
    return usuario


# "Dame el usuario que hizo la petición": cualquier ruta que lo pida queda protegida
UsuarioDep = Annotated[Usuario, Depends(usuario_actual)]

# ======== Las rutas ========


@app.get("/")
def inicio():
    return {"mensaje": "Hola desde la API de Mi Hub"}


# 18·E1: para saber si la API está viva y qué base de datos está usando
@app.get("/salud")
def salud() -> dict[str, str]:
    return {"estado": "ok", "base_de_datos": engine.dialect.name}


# 20: crear una cuenta
@app.post("/registro", status_code=201)
def registrarse(nuevo: NuevoUsuario, session: SessionDep) -> UsuarioPublico:
    correo = nuevo.correo.lower()
    if (
        session.exec(select(Usuario).where(Usuario.correo == correo)).first()
        is not None
    ):
        raise HTTPException(status_code=409, detail="Ya hay una cuenta con ese correo")
    es_el_primero = session.exec(select(Usuario)).first() is None
    usuario = Usuario(correo=correo, contrasena_hash=hasher.hash(nuevo.contrasena))
    session.add(usuario)
    if es_el_primero:
        # El primer usuario se queda con los pendientes y gastos de antes, que no tenían dueño
        for pendiente in session.exec(
            select(Pendiente).where(Pendiente.usuario_id == None)
        ):  # noqa: E711
            pendiente.usuario_id = usuario.id
        for gasto in session.exec(select(Gasto).where(Gasto.usuario_id == None)):  # noqa: E711
            gasto.usuario_id = usuario.id
    session.commit()
    session.refresh(usuario)
    return usuario  # el "-> UsuarioPublico" hace que solo salgan id y correo


# 20 E3: frenar a quien intenta adivinar una contraseña. Por correo: con 5 intentos
# fallidos en 15 minutos, ya no deja probar más (429) hasta que pasen esos 15 minutos
MAX_INTENTOS = 5
VENTANA = timedelta(minutes=15)
intentos_fallidos: dict[str, list[datetime]] = {}


def demasiados_intentos(correo: str) -> bool:
    hace_poco = datetime.now(UTC) - VENTANA
    recientes = [
        cuando for cuando in intentos_fallidos.get(correo, []) if cuando > hace_poco
    ]
    intentos_fallidos[correo] = recientes  # de paso, olvida los viejos
    return len(recientes) >= MAX_INTENTOS


# 20: entrar. OAuth2 manda los datos como formulario: username (tu correo) y password
@app.post("/token")
def entrar(
    datos: Annotated[OAuth2PasswordRequestForm, Depends()], session: SessionDep
) -> dict[str, str]:
    correo = datos.username.lower()
    if demasiados_intentos(correo):
        raise HTTPException(
            status_code=429, detail="Demasiados intentos. Espera unos minutos."
        )
    usuario = session.exec(select(Usuario).where(Usuario.correo == correo)).first()
    if usuario is None:
        hasher.verify(
            datos.password, HASH_DE_MENTIRA
        )  # tarda lo mismo, exista o no el correo
        correcta = False
    else:
        correcta = hasher.verify(datos.password, usuario.contrasena_hash)
    if not correcta:
        intentos_fallidos.setdefault(correo, []).append(datetime.now(UTC))
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")
    intentos_fallidos.pop(correo, None)  # entró: se borra su cuenta de fallos
    return {"access_token": crear_token(usuario.id), "token_type": "bearer"}


# 20 ¿quién soy? (con el token)
@app.get("/yo")
def yo(usuario: UsuarioDep) -> UsuarioPublico:
    return usuario


# 20 E4: borrar tu cuenta, con todos tus pendientes y gastos. No se puede deshacer
@app.delete("/yo", status_code=204)
def borrar_cuenta(session: SessionDep, usuario: UsuarioDep) -> None:
    for pendiente in session.exec(
        select(Pendiente).where(Pendiente.usuario_id == usuario.id)
    ):
        session.delete(pendiente)
    for gasto in session.exec(select(Gasto).where(Gasto.usuario_id == usuario.id)):
        session.delete(gasto)
    for habito in session.exec(select(Habito).where(Habito.usuario_id == usuario.id)):
        session.delete(habito)
    for articulo in session.exec(
        select(Articulo).where(Articulo.usuario_id == usuario.id)
    ):
        session.delete(articulo)
    session.delete(usuario)  # al final: sus pendientes y gastos apuntaban a él
    session.commit()


# 20 E1: cambiar la contraseña. Pide la actual: si alguien agarra tu sesión abierta, no puede cambiarla
class CambioContrasena(SQLModel):
    actual: str
    nueva: str = Field(min_length=8, max_length=100)


@app.put("/yo/contrasena", status_code=204)
def cambiar_contrasena(
    datos: CambioContrasena, session: SessionDep, usuario: UsuarioDep
) -> None:
    if not hasher.verify(datos.actual, usuario.contrasena_hash):
        raise HTTPException(
            status_code=400, detail="La contraseña actual no es correcta"
        )
    usuario.contrasena_hash = hasher.hash(datos.nueva)
    session.add(usuario)
    session.commit()


# ======== Pendientes: cada quien los suyos ========


@app.get("/pendientes")
def listar(
    session: SessionDep, usuario: UsuarioDep, hecho: bool | None = None
) -> list[Pendiente]:
    # 16·E1: primero los que faltan (False va antes que True), y en orden alfabético
    consulta = (
        select(Pendiente)
        .where(Pendiente.usuario_id == usuario.id)  # 20: solo los tuyos
        .order_by(Pendiente.hecho, Pendiente.texto)
    )
    if hecho is not None:
        consulta = consulta.where(Pendiente.hecho == hecho)
    return session.exec(consulta).all()


@app.post("/pendientes", status_code=201)
def crear(nuevo: NuevoPendiente, session: SessionDep, usuario: UsuarioDep) -> Pendiente:
    # No se vale repetir uno que todavía no está hecho (sin importar mayúsculas)
    sin_hacer = session.exec(
        select(Pendiente).where(
            Pendiente.usuario_id == usuario.id, Pendiente.hecho == False
        )  # noqa: E712
    ).all()
    if any(p.texto.lower() == nuevo.texto.lower() for p in sin_hacer):
        raise HTTPException(status_code=409, detail="Ya tienes ese pendiente")
    pendiente = Pendiente(texto=nuevo.texto, usuario_id=usuario.id)
    session.add(pendiente)
    session.commit()
    session.refresh(pendiente)
    return pendiente


# Va ANTES de /pendientes/{id}: si no, FastAPI cree que "resumen" es un id
@app.get("/pendientes/resumen")
def resumen(session: SessionDep, usuario: UsuarioDep) -> dict[str, int]:
    todos = session.exec(
        select(Pendiente).where(Pendiente.usuario_id == usuario.id)
    ).all()
    hechos = sum(1 for p in todos if p.hecho)
    return {"total": len(todos), "hechos": hechos, "faltan": len(todos) - hechos}


@app.get("/pendientes/{id}")
def ver(id: str, session: SessionDep, usuario: UsuarioDep) -> Pendiente:
    return buscar(session, id, usuario)


@app.patch("/pendientes/{id}")
def cambiar(
    id: str, cambios: CambiosPendiente, session: SessionDep, usuario: UsuarioDep
) -> Pendiente:
    pendiente = buscar(session, id, usuario)
    # Solo lo que sí mandaron: si no mandaron "texto", el texto no cambia
    pendiente.sqlmodel_update(cambios.model_dump(exclude_unset=True))
    session.add(pendiente)
    session.commit()
    session.refresh(pendiente)
    return pendiente


# 16·E2: borra todos los hechos de una vez. También va ANTES de /pendientes/{id}
@app.delete("/pendientes/hechos")
def borrar_hechos(session: SessionDep, usuario: UsuarioDep) -> dict[str, int]:
    hechos = session.exec(
        select(Pendiente).where(
            Pendiente.usuario_id == usuario.id, Pendiente.hecho == True
        )  # noqa: E712
    ).all()
    for pendiente in hechos:
        session.delete(pendiente)
    session.commit()
    return {"borrados": len(hechos)}


@app.delete("/pendientes/{id}", status_code=204)
def borrar(id: str, session: SessionDep, usuario: UsuarioDep) -> None:
    session.delete(buscar(session, id, usuario))
    session.commit()


# Una función normal, no es ruta: la usan ver, cambiar y borrar
def buscar(session: Session, id: str, usuario: Usuario) -> Pendiente:
    pendiente = session.get(Pendiente, id)
    # 20: si es de otro usuario, para ti "no existe" (404, no 403: ni le dices que existe)
    if pendiente is None or pendiente.usuario_id != usuario.id:
        raise HTTPException(status_code=404, detail="No existe ese pendiente")
    return pendiente


# ======== 19: Gastos (20: cada quien los suyos) ========


@app.get("/gastos")
def listar_gastos(
    session: SessionDep,
    usuario: UsuarioDep,
    mes: Annotated[str | None, Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")] = None,
) -> list[Gasto]:
    consulta = (
        select(Gasto).where(Gasto.usuario_id == usuario.id).order_by(Gasto.fecha.desc())
    )  # los más recientes primero
    if mes is not None:
        inicio = date.fromisoformat(mes + "-01")
        # El día 1 del mes siguiente (diciembre + 1 = enero del año que sigue)
        fin = (
            date(inicio.year + 1, 1, 1)
            if inicio.month == 12
            else date(inicio.year, inicio.month + 1, 1)
        )
        consulta = consulta.where(Gasto.fecha >= inicio, Gasto.fecha < fin)
    return session.exec(consulta).all()


@app.post("/gastos", status_code=201)
def crear_gasto(nuevo: NuevoGasto, session: SessionDep, usuario: UsuarioDep) -> Gasto:
    gasto = Gasto(**nuevo.model_dump(), usuario_id=usuario.id)
    session.add(gasto)
    session.commit()
    session.refresh(gasto)
    return gasto


# PUT: el Hub manda el gasto completo (concepto, monto, categoría y fecha), no solo lo que cambió
@app.put("/gastos/{id}")
def cambiar_gasto(
    id: str, datos: NuevoGasto, session: SessionDep, usuario: UsuarioDep
) -> Gasto:
    gasto = buscar_gasto(session, id, usuario)
    gasto.sqlmodel_update(
        datos.model_dump(exclude_unset=True)
    )  # lo que no mandaron, no se toca
    session.add(gasto)
    session.commit()
    session.refresh(gasto)
    return gasto


@app.delete("/gastos/{id}", status_code=204)
def borrar_gasto(id: str, session: SessionDep, usuario: UsuarioDep) -> None:
    session.delete(buscar_gasto(session, id, usuario))
    session.commit()


def buscar_gasto(session: Session, id: str, usuario: Usuario) -> Gasto:
    gasto = session.get(Gasto, id)
    if gasto is None or gasto.usuario_id != usuario.id:
        raise HTTPException(status_code=404, detail="No existe ese gasto")
    return gasto


# ======== 21: Hábitos ========
# Dos tablas: el hábito, y cada día que lo cumpliste (una fila por día)


class Habito(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    nombre: str = Field(max_length=60)
    creado: date = Field(default_factory=date.today)
    usuario_id: str = Field(foreign_key="usuario.id", index=True)
    # Relationship: "dame sus días" sin escribir otra consulta. cascade_delete: si borras el hábito, se van sus días
    dias: list["HabitoDia"] = Relationship(cascade_delete=True)


class HabitoDia(SQLModel, table=True):
    __tablename__ = "habito_dia"  # si no, SQLModel le pondría "habitodia"
    # La llave primaria son las DOS columnas juntas: un hábito no puede tener el mismo día dos veces
    habito_id: str = Field(
        foreign_key="habito.id", primary_key=True, ondelete="CASCADE"
    )
    dia: date = Field(primary_key=True)


class NuevoHabito(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    nombre: str = Field(min_length=1, max_length=60)


# Lo que ve tu Hub: igual que tu interface Habito de Angular (con la lista de días cumplidos)
class HabitoPublico(SQLModel):
    id: str
    nombre: str
    creado: date
    completados: list[date]


def a_publico(habito: Habito) -> HabitoPublico:
    dias = sorted(d.dia for d in habito.dias)
    return HabitoPublico(
        id=habito.id, nombre=habito.nombre, creado=habito.creado, completados=dias
    )


def buscar_habito(session: Session, id: str, usuario: Usuario) -> Habito:
    habito = session.get(Habito, id)
    if habito is None or habito.usuario_id != usuario.id:
        raise HTTPException(status_code=404, detail="No existe ese hábito")
    return habito


@app.get("/habitos")
def listar_habitos(session: SessionDep, usuario: UsuarioDep) -> list[HabitoPublico]:
    habitos = session.exec(
        select(Habito).where(Habito.usuario_id == usuario.id).order_by(Habito.creado)
    )
    return [a_publico(h) for h in habitos]


@app.post("/habitos", status_code=201)
def crear_habito(
    nuevo: NuevoHabito, session: SessionDep, usuario: UsuarioDep
) -> HabitoPublico:
    habito = Habito(nombre=nuevo.nombre, usuario_id=usuario.id)
    session.add(habito)
    session.commit()
    session.refresh(habito)
    return a_publico(habito)

# 21 E4: cuántos días cumpliste cada hábito desde una fecha. La cuenta la hace la base de datos (SQL),
# no Python: un JOIN junta cada hábito con sus días, y GROUP BY los cuenta por hábito.
class ResumenHabito(SQLModel):
    nombre: str
    dias: int
    
@app.get("/habitos/resumen")
def resumen_habitos(desde: date, session: SessionDep, usuario: UsuarioDep) -> list[ResumenHabito]:
    dias = func.count(HabitoDia.dia)
    consulta = (
        select(Habito.nombre, dias)
        # isouter: también los hábitos sin ningún día (con 0). La fecha va en el JOIN, no en el WHERE
        .join(HabitoDia, and_(HabitoDia.habito_id == Habito.id, HabitoDia.dia >= desde), isouter=True)
        .where(Habito.usuario_id == usuario.id)
        .group_by(Habito.id, Habito.nombre)
        .order_by(dias.desc(), Habito.nombre)
    )
    return [ResumenHabito(nombre =nombre, dias=total) for nombre, total in session.exec(consulta)]

# 21 E3: subir de golpe los hábitos de antes (de localStorage), con sus días
class HabitoImportado(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    nombre: str = Field(min_length=1, max_length=60)
    creado: date
    completados: list[date] = []


@app.post("/habitos/importar", status_code=201)
def importar_habitos(
    habitos: list[HabitoImportado], session: SessionDep, usuario: UsuarioDep
) -> list[HabitoPublico]:
    nuevos = []
    for h in habitos:
        habito = Habito(nombre=h.nombre, creado=h.creado, usuario_id=usuario.id)
        # Con la Relationship, sus días se guardan junto con él. set(): sin días repetidos
        habito.dias = [HabitoDia(dia=dia) for dia in set(h.completados)]
        session.add(habito)
        nuevos.append(habito)
    session.commit()  # un solo commit: se guardan todos, o ninguno
    for habito in nuevos:
        session.refresh(habito)
    return [a_publico(h) for h in nuevos]


@app.patch("/habitos/{id}")
def renombrar_habito(
    id: str, cambios: NuevoHabito, session: SessionDep, usuario: UsuarioDep
) -> HabitoPublico:
    habito = buscar_habito(session, id, usuario)
    habito.nombre = cambios.nombre
    session.add(habito)
    session.commit()
    session.refresh(habito)
    return a_publico(habito)


@app.delete("/habitos/{id}", status_code=204)
def borrar_habito(id: str, session: SessionDep, usuario: UsuarioDep) -> None:
    session.delete(
        buscar_habito(session, id, usuario)
    )  # cascade_delete: sus días también
    session.commit()


# Marcar un día: PUT, porque hacerlo dos veces deja lo mismo (el día marcado), sin error
@app.put("/habitos/{id}/dias/{dia}", status_code=204)
def marcar_dia(id: str, dia: date, session: SessionDep, usuario: UsuarioDep) -> None:
    habito = buscar_habito(session, id, usuario)
    if (
        session.get(HabitoDia, (habito.id, dia)) is None
    ):  # la llave de dos columnas va como tupla
        session.add(HabitoDia(habito_id=habito.id, dia=dia))
        session.commit()


@app.delete("/habitos/{id}/dias/{dia}", status_code=204)
def desmarcar_dia(id: str, dia: date, session: SessionDep, usuario: UsuarioDep) -> None:
    habito = buscar_habito(session, id, usuario)
    marcado = session.get(HabitoDia, (habito.id, dia))
    if marcado is not None:
        session.delete(marcado)
        session.commit()


# ======== 21: Inventario ========

CategoriaArticulo = Literal["despensa", "limpieza", "oficina", "herramientas", "otros"]


class NuevoArticulo(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    nombre: str = Field(min_length=1, max_length=40)
    categoria: CategoriaArticulo
    cantidad: int = Field(ge=0)  # ge: mayor o igual que 0
    minimo: int = Field(ge=0)
    ubicacion: str = Field(default="", max_length=30)


class Articulo(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    nombre: str = Field(max_length=40)
    categoria: str = Field(max_length=20)
    cantidad: int
    minimo: int
    ubicacion: str = Field(default="", max_length=30)
    actualizado: date = Field(default_factory=date.today)
    usuario_id: str = Field(foreign_key="usuario.id", index=True)


class Ajuste(SQLModel):
    cuanto: int  # +1 o -1 desde la lista


def buscar_articulo(session: Session, id: str, usuario: Usuario) -> Articulo:
    articulo = session.get(Articulo, id)
    if articulo is None or articulo.usuario_id != usuario.id:
        raise HTTPException(status_code=404, detail="No existe ese artículo")
    return articulo


@app.get("/inventario")
def listar_articulos(session: SessionDep, usuario: UsuarioDep) -> list[Articulo]:
    return session.exec(
        select(Articulo)
        .where(Articulo.usuario_id == usuario.id)
        .order_by(Articulo.nombre)
    ).all()


# 21 E1: la lista del súper: lo que ya llegó a su mínimo, en orden alfabético
@app.get("/inventario/por-acabarse")
def por_acabarse(session: SessionDep, usuario: UsuarioDep) -> list[Articulo]:
    consulta = (
        select(Articulo)
        .where(Articulo.usuario_id == usuario.id, Articulo.cantidad <= Articulo.minimo)
        .order_by(Articulo.nombre)
    )
    return session.exec(consulta).all()


@app.post("/inventario", status_code=201)
def crear_articulo(
    nuevo: NuevoArticulo, session: SessionDep, usuario: UsuarioDep
) -> Articulo:
    articulo = Articulo(**nuevo.model_dump(), usuario_id=usuario.id)
    session.add(articulo)
    session.commit()
    session.refresh(articulo)
    return articulo


@app.put("/inventario/{id}")
def cambiar_articulo(
    id: str, datos: NuevoArticulo, session: SessionDep, usuario: UsuarioDep
) -> Articulo:
    articulo = buscar_articulo(session, id, usuario)
    articulo.sqlmodel_update(datos.model_dump())
    articulo.actualizado = date.today()
    session.add(articulo)
    session.commit()
    session.refresh(articulo)
    return articulo


# El +1 / -1 de la lista: la cuenta la hace la API, y nunca baja de 0
@app.patch("/inventario/{id}/ajustar")
def ajustar_articulo(
    id: str, ajuste: Ajuste, session: SessionDep, usuario: UsuarioDep
) -> Articulo:
    articulo = buscar_articulo(session, id, usuario)
    articulo.cantidad = max(0, articulo.cantidad + ajuste.cuanto)
    articulo.actualizado = date.today()
    session.add(articulo)
    session.commit()
    session.refresh(articulo)
    return articulo


@app.delete("/inventario/{id}", status_code=204)
def borrar_articulo(id: str, session: SessionDep, usuario: UsuarioDep) -> None:
    session.delete(buscar_articulo(session, id, usuario))
    session.commit()
