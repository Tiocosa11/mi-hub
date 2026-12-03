from datetime import date
from uuid import uuid4

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

app = FastAPI(title="API de Mi Hub")


# ===== Los modelos: la forma de los datos (como las interfaces de TypeScript) =====

# Lo que el Hub manda para crear un pendiente
class NuevoPendiente(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)  # quita espacios al inicio y al final
    texto: str = Field(min_length=1, max_length=120)


# Lo que el Hub manda para cambiar uno: todo es opcional
class CambiosPendiente(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    texto: str | None = Field(default=None, min_length=1, max_length=120)
    hecho: bool | None = None


# Un pendiente completo, igual que la interfaz Pendiente del Hub
class Pendiente(BaseModel):
    id: str
    texto: str
    hecho: bool = False
    creado: str  # 'YYYY-MM-DD'


# ===== Los datos =====
# Por ahora viven en memoria: si apagas la API, se borran (en el Módulo 16, base de datos)
pendientes: dict[str, Pendiente] = {}


# ===== Las rutas (endpoints) =====

@app.get("/")
def inicio():
    return {"mensaje": "Hola desde la API de Mi Hub"}


@app.get("/pendientes")
def listar(hecho: bool | None = None) -> list[Pendiente]:
    todos = list(pendientes.values())
    if hecho is None:
        return todos
    return [p for p in todos if p.hecho == hecho]


@app.post("/pendientes", status_code=201)
def crear(nuevo: NuevoPendiente) -> Pendiente:
    #15E3: no se vale repetir uno que todavía no está hecho (sin importar mayúsculas)
    if any(p.texto.lower() == nuevo.texto.lower() and not p.hecho for p in pendientes.values()):
        raise HTTPException(status_code=409, detail="Ya tienes ese pendiente")
    pendiente = Pendiente(id=str(uuid4()), texto=nuevo.texto, creado=date.today().isoformat())
    pendientes[pendiente.id] = pendiente
    return pendiente

@app.get("/pendientes/resumen")
def resumen() -> dict[str, int]:
    hechos = sum(1 for p in pendientes.values() if p.hecho)
    return {"total": len(pendientes), "hechos": hechos, "faltan": len(pendientes) - hechos}
    
@app.get("/pendientes/{id}")
def ver(id: str) -> Pendiente:
    return buscar(id)


@app.patch("/pendientes/{id}")
def cambiar(id: str, cambios: CambiosPendiente) -> Pendiente:
    pendiente = buscar(id)
    # Solo lo que sí mandaron: si no mandaron "texto", el texto no cambia
    actualizado = pendiente.model_copy(update=cambios.model_dump(exclude_unset=True))
    pendientes[id] = actualizado
    return actualizado


@app.delete("/pendientes/{id}", status_code=204)
def borrar(id: str) -> None:
    buscar(id)  # si no existe, responde 404
    del pendientes[id]


# Una función normal, no es ruta: la usan ver, cambiar y borrar
def buscar(id: str) -> Pendiente:
    if id not in pendientes:
        raise HTTPException(status_code=404, detail="No existe ese pendiente")
    return pendientes[id]

#15 E1
def test_filtrar_por_hecho():
    a = cliente.post("/pendientes", json={"texto": "A"}).json()
    cliente.post("/pendientes", json={"texto": "B"})
    cliente.patch(f"/pendientes/{a['id']}", json={"hecho": True})

    assert [p["texto"] for p in cliente.get("/pendientes?hecho=true").json()] == ["A"]
    assert [p["texto"] for p in cliente.get("/pendientes?hecho=false").json()] == ["B"]
    assert len(cliente.get("/pendientes").json()) == 2