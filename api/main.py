import os
from contextlib import asynccontextmanager
from datetime import date
from typing import Annotated
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ConfigDict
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

# Lo que corre una vez, al arrancar la API: crea la tabla si todavía no existe
@asynccontextmanager
async def lifespan(app: FastAPI):
    SQLModel.metadata.create_all(engine)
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