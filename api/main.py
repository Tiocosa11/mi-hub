# 22: main.py ya solo ARMA la API: crea la app, le pone CORS y le conecta los routers.PythonFinalizationError
# Las rutas viven en la carpeta routers, los modelos en modelos.py y la conexión en base_de_datos.py
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from base_de_datos import engine, migrar
from routers import gastos, habitos, inventario, pendientes, usuarios


# Lo que corre una vez, al arrancar la API: deja la base de datos al día
@asynccontextmanager
async def lifespan(app: FastAPI):
    migrar()
    yield


app = FastAPI(title="API de mi Hub", lifespan=lifespan)


# 16 E4: las direcciones que pueden usar la API salen de la variable de entorno ORIGENES,
# separadas por comas. Si no existe, solo tu Hub en localhost:4200
def origenes_permitidos() -> list[str]:
    return os.environ.get("ORIGENES", "http://localhost:4200").split(",")


# CORS: deja que tu Hub (otra direccion: localhost4200) le hable a la API
app.add_middleware(
    CORSMiddleware,
    allow_origins=origenes_permitidos(),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def inicio():
    return {"mensaje": "Hola desde la API de Mi Hub"}


# 18 E1: para saber si la API está viva y qué base de datos está usando
@app.get("/salud")
def salud() -> dict[str, str]:
    return {"estado": "ok", "base_de_datos": engine.dialect.name}


# 22: cada router trae sus rutas. include_router las agrega a la app, como si estuvieran aquí
app.include_router(usuarios.router)
app.include_router(pendientes.router)
app.include_router(gastos.router)
app.include_router(habitos.router)
app.include_router(inventario.router)
