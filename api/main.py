import os
from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path
from typing import Annotated, Literal
from uuid import uuid4

from alembic import command
from alembic.config import Config
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ConfigDict
from sqlalchemy import Engine
from sqlmodel import Field, Session, SQLModel, create_engine, select

# ========= Los modelos ========

# Lo que el Hub manda para crear un pendiente (no es tabla: solo valida)
class NuevoPendiente(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    texto: str = Field(min_length=1, max_length=120)

# lo que el Hub manda para cambiar uno: todo es opcional
class CambiosPendiente(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    texto: str | None = Field(default=None, min_length=1, max_length=120)
    hecho: bool | None = None

# table=True: además de modelo, es una TABLA de la base de datos
class Pendiente(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    texto: str = Field(max_length = 120)
    hecho: bool = False
    creado: str = Field(default_factory=lambda: date.today().isoformat())

# 19: los gastos. Las mismas categorias que en tu Angular (gasto.ts)
Categoria = Literal["comida", "transporte", "casa", "servicios", "salud", "diversion", "otros"]

#Lo que el hub manda para crear o cambiar un gasto (valida, no es tabla)
class NuevoGasto(SQLModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    concepto: str = Field(min_length=1, max_length=60)
    monto: float =Field(gt=0)
    categoria: Categoria
    fecha: date # llega como "2026-12-07"; si no es una fecha de verdad, 422
    nota: str | None = Field(default=None, max_length=200) # 19 E2: opcional

class Gasto(SQLModel, table= True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    concepto: str =Field(max_length=60)
    monto: float
    categoria: str = Field(max_length=20)
    fecha: date
    nota: str | None = Field(default=None, max_length= 200)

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
    # pool_pre_ping: antes de usar una conexión, revisa que siga viva (Neon se duerme si no lo usas)
    engine = create_engine(URL_BD, pool_pre_ping=True)

# Una sesión por petición: se abre al llegar y se cierra al responder
def get_session():
    with Session(engine) as session:
        yield session


# 'Dame una sesión": cualquier ruta que pida SessionDep la recibe sola
SessionDep = Annotated[Session, Depends(get_session)]

# 19: aplica las migraciones que falten (las de la carpeta migraciones), en orden.
# En tu Mac, a tu pendientes.db; en FastAPI Cloud, a Neon. Las que ya se aplicron no se repiten
def migrar(motor: Engine = engine) -> None:
    config = Config(Path(__file__).parent / "alembic.ini")
    with motor.begin() as conexion:
        config.attributes["conexion"]= conexion
        command.upgrade(config, "head")
        
# Lo que corre una vez, al arrancar la API: deja la base de datos al día
@asynccontextmanager
async def lifespan(app:FastAPI):
    migrar()
    yield

app = FastAPI(title="API de mi Hub", lifespan=lifespan)

# 16 E4: las direcciones que pueden usar la API salen de la variable de entorno Origenes,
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

# ======== Las Rutas =====

@app.get("/")
def inicio():
    return {"mensaje": "Hola desde la API de Mi Hub"}


#18 E1: para saber si la API esta viva y que base de datos esta usando
@app.get("/salud")
def salud() -> dict[str, str]:
    return {"estado": "ok", "base_de_datos": engine.dialect.name}


@app.get("/pendientes")
def listar(session: SessionDep, hecho: bool | None = None) -> list[Pendiente]:
    # 16 E1: primero los que faltan (False va antes que True), y en orden, alfabético
    consulta = select(Pendiente).order_by(Pendiente.hecho, Pendiente.texto)
    if hecho is not None:
        consulta = consulta.where(Pendiente.hecho == hecho)
    return session.exec(consulta).all()

@app.post("/pendientes", status_code=201)
def crear(nuevo: NuevoPendiente, session: SessionDep) -> Pendiente:
    # No se vale repetir uno que todavía no está hecho (sin importar mayúsculas)
    sin_hacer = session.exec(select(Pendiente).where(Pendiente.hecho == False)).all() # noqa: E712
    if any(p.texto.lower() == nuevo.texto.lower() for p in sin_hacer):
        raise HTTPException(status_code=409, detail="Ya tienes ese pendiente")
    pendiente = Pendiente(texto=nuevo.texto)
    session.add(pendiente) # "quiero guardar esto"
    session.commit() # guardalo ya": aqui se escribe en el archivo
    session.refresh(pendiente) # vuelve a leerlo, tal como quedó guardado
    return pendiente

# Va ANTES de /pendientes/{id}: sino, FastAPI cree que "resumen" es un id
@app.get("/pendientes/resumen")
def resumen(session: SessionDep) -> dict[str, int]:
    todos = session.exec(select(Pendiente)).all()
    hechos = sum(1 for p in todos if p.hecho)
    return {"total": len(todos), "hechos": hechos, "faltan": len(todos) - hechos}

@app.get("/pendientes/{id}")
def ver(id:str, session: SessionDep) -> Pendiente:
    return buscar(session, id)

@app.patch("/pendientes/{id}")
def cambiar(id: str, cambios: CambiosPendiente, session: SessionDep) -> Pendiente:
    pendiente = buscar(session, id)
    # Solo que sí mandaron: si no mandaron "texto", el texto no cambia
    pendiente.sqlmodel_update(cambios.model_dump(exclude_unset=True))
    session.add(pendiente)
    session.commit()
    session.refresh(pendiente)
    return pendiente

# 16 E2: borra todos los hecho de una vez. También va ANTES de /Pendientes/{id}
@app.delete("/pendientes/hechos")
def borrar_hechos(session: SessionDep) -> dict[str, int]:
    hechos = session.exec(select(Pendiente).where(Pendiente.hecho == True)).all() # noqa: E712
    for pendiente in hechos:
        session.delete(pendiente)
    # Fuera del for: guarda y responde una vez, ya que borró todos
    session.commit()
    return{"borrados": len(hechos)}
    
@app.delete("/pendientes/{id}", status_code=204)
def borrar(id: str, session: SessionDep) -> None:
    pendiente = buscar(session, id)
    session.delete(pendiente)
    session.commit()

# Una función normal, no es ruta: la usan ver, cambiar y borrar
def buscar(session: Session, id: str) -> Pendiente:
    pendiente = session.get(Pendiente, id) # busca por la llave primaria
    if pendiente is None:
        raise HTTPException(status_code=404, detail="No existe ese pendiente")
    return pendiente

# ======== 19: Gastos ========

@app.get("/gastos")
def listar_gastos(
    session: SessionDep,
    mes: Annotated[str | None, Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")] = None,
) -> list[Gasto]:
    consulta = select(Gasto).order_by(Gasto.fecha.desc()) # los más recientes primero
    if mes is not None:
        inicio = date.fromisoformat(mes + "-01")
        # El dia 1 del mes siguiente (diciembre + 1 = enero del año que sigue)
        fin = date(inicio.year + 1, 1, 1) if inicio.month == 12 else date(inicio.year, inicio.month + 1, 1)
        consulta = consulta.where(Gasto.fecha >= inicio, Gasto.fecha < fin)
    return session.exec(consulta).all()


@app.post("/gastos", status_code=201)
def crear_gasto(nuevo: NuevoGasto, session: SessionDep) -> Gasto:
    gasto = Gasto(**nuevo.model_dump())
    session.add(gasto)
    session.commit()
    session.refresh(gasto)
    return gasto


# PU: el Hub manda el gasto completo (concepto, monto, categoria)
@app.put("/gastos/{id}")
def cambiar_gasto(id: str, datos: NuevoGasto, session: SessionDep) -> Gasto:
    gasto = buscar_gasto(session, id)
    gasto.sqlmodel_update(datos.model_dump(exclude_unset=True))
    session.add(gasto)
    session.commit()
    session.refresh(gasto)
    return gasto


@app.delete("/gastos/{id}", status_code=204)
def borrar_gasto(id: str, session: SessionDep) -> None:
    session.delete(buscar_gasto(session, id))
    session.commit()



def buscar_gasto(session: Session, id: str) -> Gasto:
    gasto = session.get(Gasto, id)
    if gasto is None:
        raise HTTPException(status_code=404, detail="No existe ese gasto")
    return gasto