# 19: Alembic corre este archivo en cada migración: le dice que tablas hay y a qué base conectarse
from logging.config import fileConfig

from alembic import context
from sqlmodel import SQLModel


import modelos # noqa: F401 (22: al importarlo, SQLModel conoce TODAS tus tablas)
from base_de_datos import engine


config = context.config
# Para --autogenerate: compara tus modelos con la base de datos y escribe lo que falta
target_metadata = SQLModel.metadata



def correr(conexion) -> None:
    context.configure(connection=conexion, target_metadata=target_metadata, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()


conexion = config.attributes.get("conexion")
if conexion is not None:
    # Desde la API al arrancar (o desde una prueba): usa la conexión que le pasaron
    correr(conexion)
elif config.config_file_name is not None:
    fileConfig(config.config_file_name)
    with engine.connect() as conexion:
        correr(conexion)