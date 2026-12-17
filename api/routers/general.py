# 22 E1: las rutas que no son de ninguna sección: el saludo y /salud
from fastapi import APIRouter

from base_de_datos import engine

router = APIRouter(tags=["general"])


@router.get("/")
def inicio():
    return {"mensaje": "Hola desde la API de Mi Hub"}


# 18 E1: para saber si la API está viva y qué base de datos está usando
@router.get("/salud")
def salud() -> dict[str, str]:
    return {"estado": "ok", "base_de_datos": engine.dialect.name}
