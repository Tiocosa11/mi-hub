import pytest
from fastapi.testclient import TestClient


from main import app, pendientes

# Un "navegador de mentiras" que le habla a la API sin levantar el servidor
cliente = TestClient(app)


# autouse: corre antes de CADA prueba, como el beforeEch de Vitest
@pytest.fixture(autouse=True)
def limpiar():
    pendientes.clear()




def test_al_inicio_no_hay_pendientes():
    respuesta = cliente.get("/pendientes")
    assert respuesta.status_code == 200
    assert respuesta.json() == []


def test_crear_un_pendiente():
    respuesta = cliente.post("/pendientes", json ={"texto": " Pagar la luz" })
    assert respuesta.status_code == 201
    datos = respuesta.json()
    assert datos["texto"] == "Pagar la luz" # sin los espacios
    assert datos["hecho"] is False
    assert len(datos["id"]) == 36 # un uuid
    assert cliente.get("/pendientes").json() == [datos]


def test_texto_vacio_es_error_422():
    respuesta = cliente.post("/pendientes", json={"texto": "   "})
    assert respuesta.status_code == 422


def test_ver_uno_que_no_existe_es_404():
    respuesta = cliente.get("/pendientes/no-existe")
    assert respuesta.status_code == 404
    assert respuesta.json() == {"detail": "No existe ese pendiente"}


def test_marcar_como_hecho_no_cambia_el_texto():
    creado = cliente.post("/pendientes", json={"texto": "Llamar a mamá"}).json()
    respuesta = cliente.patch(f"/pendientes/{creado['id']}", json={"hecho": True})
    assert respuesta.status_code == 200
    assert respuesta.json() == {**creado, "hecho": True}


def test_borrar():
    creado = cliente.post("/pendientes", json={"texto": "Algo"}).json()
    assert cliente.delete(f"/pendientes/{creado['id']}").status_code == 204
    assert cliente.get(f"/pendientes/{creado['id']}").status_code == 404


#15-E2
def test_resumen():
    a = cliente.post("/pendientes", json={"texto": "A"}).json()
    cliente.post("/pendientes", json={"texto": "B"})
    cliente.patch(f"/pendientes/{a['id']}", json={"hecho": True})

    respuesta = cliente.get("/pendientes/resumen")
    assert respuesta.status_code == 200
    assert respuesta.json() == {"total": 2, "hechos": 1, "faltan": 1}


#15E3
def test_no_se_repite_uno_pendiente():
    primero = cliente.post("/pendientes", json={"texto": "Pagar la luz"})
    repetido = cliente.post("/pendientes", json={"texto": "PAGAR LA LUZ"})

    assert repetido.status_code == 409
    assert repetido.json() == {"detail": "Ya tienes ese pendiente"}

    # Ya Hecho, sí se puede volver a agregar
    cliente.patch(f"/pendientes/{primero.json()['id']}", json={"hecho": True})
    assert cliente.post("/pendientes", json={"texto": "Pagar la luz" }).status_code== 201

# 15 E1
def test_filtrar_por_hecho():
    a = cliente.post("/pendientes", json ={"texto": "A"}).json()
    cliente.post("/pendientes", json={"texto": "B"})
    cliente.patch(f"/pendientes/{a['id']}", json={"hecho": True})

    assert [p["texto"] for p in cliente.get("/pendientes?hecho=true").json()] == ["A"]
    assert [p["texto"] for p in cliente.get("/pendientes?hecho=false").json()] == ["B"]
    assert len(cliente.get("/pendientes").json()) == 2