# 22: todo lo de la conexión a la base de dats: el engine, la sesión de cada petición y migrar
import os
from pathlib import Path
from typing import Annotated

from alembic import command
from alembic.config import Config
from fastapi import Depends
from sqlalchemy import Engine
from sqlmodel import Session, create_engine


# 18 en tu Mac, el archivo pendientes.db. En internet, Postgres (Neon):  su dirección llega
# en la variable de entorno DATABASE_URL. Trae la contraseña: nunca va en el código ni en Github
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


# Una sesión por petición: se abre al llegar y se cierra la responder
def get_session():
    with Session(engine) as session:
        yield session


# "Dame una sesión": cualquier ruta que pida SessionDep la recibe sola
SessionDep = Annotated[Session, Depends(get_session)]


# 19: aplica las migraciones que falten (las de la carpeta migraciones), en orden.
# En tu Mac, a tu pendientes.db; en FastAPI Cloud, a Neon. Las que ya se aplicaron  no se repiten
def migrar(motor: Engine = engine) -> None:
    config = Config(Path(__file__).parent / "alembic.ini")
    with motor.begin() as conexion:
        config.attributes["conexion"] = conexion
        command.upgrade(config, "head")
