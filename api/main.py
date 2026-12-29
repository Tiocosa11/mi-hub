# 22: main.py ya solo ARMA la API: crea la app, le pone CORS y le conecta los routers.
# Las rutas viven en la carpeta routers, los modelos en modelos.py y la conexión en base_de_datos.py
import os
import time  # 22 E4
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from base_de_datos import migrar
from routers import avisos, gastos, general, habitos, inventario, pendientes, usuarios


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


# CORS: deja que tu Hub (otra dirección: localhost:4200) le hable a la API
app.add_middleware(
    CORSMiddleware,
    allow_origins=origenes_permitidos(),
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Tiempo"],
)


# 22 E4: un middleware corre en TODAS las peticiones: antes y después de la ruta, sea cual sea.
# Mide cuánto tardó la API (sin contar el viaje por internet) y lo pone en la respuesta
@app.middleware("http")
async def medir_tiempo(request: Request, call_next):
    inicio = time.perf_counter()
    respuesta = await call_next(request)  # aqui corre la ruta
    ms = (time.perf_counter() - inicio) * 1000
    respuesta.headers["X-Tiempo"] = f"{ms:.1f}ms"
    return respuesta


# 22: cada router trae sus rutas. include_router las agrega a la app, como si estuvieran aquí
app.include_router(general.router)  # 22 E1
app.include_router(usuarios.router)
app.include_router(pendientes.router)
app.include_router(gastos.router)
app.include_router(habitos.router)
app.include_router(inventario.router)
app.include_router(avisos.router)  # 30


# 24 E1: encabezados de seguridad en TODAS las respuestas. Le dicen al navegador qué no permitir
@app.middleware("http")
async def encabezados_de_seguridad(request: Request, call_next):
    respuesta = await call_next(request)
    respuesta.headers["X-Content-Type-Options"] = "nosniff"  # no adivines qué tipo de archivo es
    respuesta.headers["X-Frame-Options"] = "DENY"  # nadie puede meter  tu API en un <iframe>
    respuesta.headers["Referrer-Policy"] = "no-referrer"  # no cuentes de qué página venías
    # Solo HTTPS durante un año (en tu Mac, con http, el navegador lo ignora)
    respuesta.headers["Strict-Transport-Security"] = "max-age=31536000"
    return respuesta
