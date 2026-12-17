# 22 E2: conftest.py es un archivo especial de pytest: sus fixtures sirven en TODOS los
# test_*.py de esta carpeta, sin importarlas. Por eso ya no va Wfrom test_main import cliente"
import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine
from sqlmodel.pool import StaticPool


from base_de_datos import get_session
from main import app


# Cada prueba recibe su propio cliente, con una base de datos NUEVA y en memoria:
# no toca tu pendienetes.db y no se mezclan los datos entre pruebas
@pytest.fixture
def cliente():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    SQLModel.metadata.create_all(engine)

    def session_de_prueba():
        with Session(engine) as session:
            yield session

    # "Cuando una ruta pida get_session, dale esta otra"
    app.dependency_overrides[get_session] = session_de_prueba
    cliente = TestClient(app)
    # 20: las rutas piden sesión. Creamos una cuenta, entramos, y el cliente manda su token siempre
    cliente.post(
        "/registro", json={"correo": "fede@ejemplo.com", "contrasena": "contrasena123"}
    )
    datos = {"username": "fede@ejemplo.com", "password": "contrasena123"}
    token = cliente.post("/token", data=datos).json()["access_token"]
    cliente.headers["Authorization"] = f"Bearer {token}"
    yield cliente
    app.dependency_overrides.clear()