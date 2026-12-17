import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine
from sqlmodel.pool import StaticPool

from base_de_datos import get_session, url_base_de_datos
from main import app, origenes_permitidos


# Cada prueba recibe su propio cliente, con una base de datos NUEVA y en memoria:
# no toca tu pendientes.db y no se mezclan los datos entre pruebas
@pytest.fixture
def cliente():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    SQLModel.metadata.create_all(engine)

    def session_de_prueba():
        with Session(engine) as session:
            yield session

    # "Cuando una ruta pida get_session, dale esta otra"
    app.dependency_overrides[get_session] = session_de_prueba
    cliente = TestClient(app)
    # 20: las rutas piden sesión. Creamos una cuenta, entramos, y el cliente manda su token siempre
    cliente.post("/registro", json={"correo": "fede@ejemplo.com", "contrasena": "contrasena123"})
    datos = {"username": "fede@ejemplo.com", "password": "contrasena123"}
    token = cliente.post("/token", data=datos).json()["access_token"]
    cliente.headers["Authorization"] = f"Bearer {token}"
    yield cliente
    app.dependency_overrides.clear()


def test_al_inicio_no_hay_pendientes(cliente):
    respuesta = cliente.get("/pendientes")
    assert respuesta.status_code == 200
    assert respuesta.json() == []


def test_crear_un_pendiente(cliente):
    respuesta = cliente.post("/pendientes", json={"texto": "  Pagar la luz  "})
    assert respuesta.status_code == 201
    datos = respuesta.json()
    assert datos["texto"] == "Pagar la luz"  # sin los espacios
    assert datos["hecho"] is False
    assert len(datos["id"]) == 36  # un uuid
    assert cliente.get("/pendientes").json() == [datos]


def test_texto_vacio_es_error_422(cliente):
    respuesta = cliente.post("/pendientes", json={"texto": "   "})
    assert respuesta.status_code == 422


def test_ver_uno_que_no_existe_es_404(cliente):
    respuesta = cliente.get("/pendientes/no-existe")
    assert respuesta.status_code == 404
    assert respuesta.json() == {"detail": "No existe ese pendiente"}


def test_marcar_como_hecho_no_cambia_el_texto(cliente):
    creado = cliente.post("/pendientes", json={"texto": "Llamar a mamá"}).json()
    respuesta = cliente.patch(f"/pendientes/{creado['id']}", json={"hecho": True})
    assert respuesta.status_code == 200
    assert respuesta.json() == {**creado, "hecho": True}
    assert cliente.get(f"/pendientes/{creado['id']}").json()["hecho"] is True  # quedó guardado


def test_borrar(cliente):
    creado = cliente.post("/pendientes", json={"texto": "Algo"}).json()
    assert cliente.delete(f"/pendientes/{creado['id']}").status_code == 204
    assert cliente.get(f"/pendientes/{creado['id']}").status_code == 404


def test_filtrar_por_hecho(cliente):
    a = cliente.post("/pendientes", json={"texto": "A"}).json()
    cliente.post("/pendientes", json={"texto": "B"})
    cliente.patch(f"/pendientes/{a['id']}", json={"hecho": True})

    assert [p["texto"] for p in cliente.get("/pendientes?hecho=true").json()] == ["A"]
    assert [p["texto"] for p in cliente.get("/pendientes?hecho=false").json()] == ["B"]
    assert len(cliente.get("/pendientes").json()) == 2


def test_resumen(cliente):
    a = cliente.post("/pendientes", json={"texto": "A"}).json()
    cliente.post("/pendientes", json={"texto": "B"})
    cliente.patch(f"/pendientes/{a['id']}", json={"hecho": True})

    assert cliente.get("/pendientes/resumen").json() == {"total": 2, "hechos": 1, "faltan": 1}


def test_no_se_repite_uno_pendiente(cliente):
    primero = cliente.post("/pendientes", json={"texto": "Pagar la luz"})
    repetido = cliente.post("/pendientes", json={"texto": "PAGAR LA LUZ"})
    assert repetido.status_code == 409
    assert repetido.json() == {"detail": "Ya tienes ese pendiente"}

    # Ya hecho, sí se puede volver a agregar
    cliente.patch(f"/pendientes/{primero.json()['id']}", json={"hecho": True})
    assert cliente.post("/pendientes", json={"texto": "Pagar la luz"}).status_code == 201


# Módulo 16: CORS
def test_cors_deja_pasar_al_hub(cliente):
    respuesta = cliente.get("/pendientes", headers={"Origin": "http://localhost:4200"})
    assert respuesta.headers["access-control-allow-origin"] == "http://localhost:4200"


def test_cors_no_deja_pasar_a_otros(cliente):
    respuesta = cliente.get("/pendientes", headers={"Origin": "https://otro-sitio.com"})
    assert "access-control-allow-origin" not in respuesta.headers


# 16 E1
def test_primero_los_que_faltan_y_en_orden(cliente):
    a = cliente.post("/pendientes", json={"texto": "Comprar pan"}).json()
    cliente.post("/pendientes", json={"texto": "Barrer"})
    cliente.post("/pendientes", json={"texto": "Lavar el coche"})
    cliente.patch(f"/pendientes/{a['id']}", json={"hecho": True})

    textos = [p["texto"] for p in cliente.get("/pendientes").json()]
    assert textos == ["Barrer", "Lavar el coche", "Comprar pan"]



# 16 E2
def test_borrar_los_hechos(cliente):
    a = cliente.post("/pendientes", json={"texto": "A"}).json()
    b = cliente.post("/pendientes", json={"texto": "B"}).json()
    cliente.post("/pendientes", json={"texto": "C"})
    cliente.patch(f"/pendientes/{a['id']}", json={"hecho": True})
    cliente.patch(f"/pendientes/{b['id']}", json={"hecho": True})

    respuesta = cliente.delete("/pendientes/hechos")
    assert respuesta.status_code == 200
    assert respuesta.json() == {"borrados": 2}
    assert [p["texto"] for p in cliente.get("/pendientes").json()] == ["C"]


#16 E4
def test_origenes_por_defecto(monkeypatch):
    monkeypatch.delenv("ORIGENES", raising=False)
    assert origenes_permitidos() == ["http://localhost:4200"]

def test_origenes_desde_la_variable(monkeypatch):
    monkeypatch.setenv("ORIGENES", "http://localhost:4200,https://tiocosa11.github.io")
    assert origenes_permitidos() == ["http://localhost:4200", "https://tiocosa11.github.io"]


# 18: la base de datos sale de DATABASE_URL
def test_base_de_datos_por_defecto(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    assert url_base_de_datos() == "sqlite:///pendientes.db"

def test_base_de_datos_desde_la_variable(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgres://yo:clave@servidor/neondb")
    assert url_base_de_datos() == "postgresql://yo:clave@servidor/neondb"


# 18 E1: en las pruebas no hay DATABASE_URL, asiq ue es SQLite
def test_salud(cliente):
    respuesta = cliente.get("/salud")
    assert respuesta.status_code == 200
    assert respuesta.json() == {"estado": "ok", "base_de_datos": "sqlite"}
    
# 22 E1: cada ruta sale en su grupo de /docs (el tag de su router)
def test_cada_ruta_en_su_grupo():
    rutas = app.openapi()["paths"]
    assert rutas["/salud"]["get"]["tags"] == ["general"]
    assert rutas["/token"]["post"]["tags"] == ["usuarios"]
    assert rutas["/gastos"]["get"]["tags"] == ["gastos"]
    assert rutas["/habitos/{id}/dias/{dia}"]["put"]["tags"] == ["hábitos"]
    assert rutas["/inventario/por-acabarse"]["get"]["tags"] == ["inventario"]