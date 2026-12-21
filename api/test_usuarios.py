# 20: las pruebas de las cuentas y las sesiones
from datetime import UTC, date, datetime, timedelta

import jwt
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine, select
from sqlmodel.pool import StaticPool

from base_de_datos import get_session
from main import app
from modelos import Gasto, Pendiente, Usuario
from sesiones import ALGORITMO, CLAVE_SECRETA


def test_sin_token_no_hay_nada(cliente):
    anonimo = TestClient(app)  # sin el encabezado Authorization
    assert anonimo.get("/pendientes").status_code == 401
    assert anonimo.get("/gastos").status_code == 401
    assert anonimo.get("/yo").status_code == 401


def test_yo_dice_quien_eres_y_nunca_el_hash(cliente):
    yo = cliente.get("/yo").json()
    assert yo["correo"] == "fede@ejemplo.com"
    assert set(yo) == {"id", "correo"}


def test_no_se_repite_el_correo_ni_se_aceptan_contrasenas_cortas(cliente):
    repetido = cliente.post(
        "/registro", json={"correo": "FEDE@ejemplo.com", "contrasena": "otra-contrasena"}
    )
    assert repetido.status_code == 409
    assert (
        cliente.post(
            "/registro", json={"correo": "ana@ejemplo.com", "contrasena": "corta"}
        ).status_code
        == 422
    )
    assert (
        cliente.post(
            "/registro", json={"correo": "no-es-correo", "contrasena": "contrasena123"}
        ).status_code
        == 422
    )


def test_contrasena_incorrecta_es_401(cliente):
    datos = {"username": "fede@ejemplo.com", "password": "no-es-esta"}
    assert cliente.post("/token", data=datos).status_code == 401
    datos = {"username": "nadie@ejemplo.com", "password": "contrasena123"}
    assert cliente.post("/token", data=datos).status_code == 401


def test_un_token_falso_o_vencido_no_sirve(cliente):
    anonimo = TestClient(app)
    falso = jwt.encode(
        {"sub": "alguien"}, "otra-clave-que-no-es-la-de-la-api-0000", algorithm=ALGORITMO
    )
    assert anonimo.get("/yo", headers={"Authorization": f"Bearer {falso}"}).status_code == 401

    yo = cliente.get("/yo").json()
    vencido = jwt.encode(
        {"sub": yo["id"], "exp": datetime.now(UTC) - timedelta(minutes=1)},
        CLAVE_SECRETA,
        algorithm=ALGORITMO,
    )
    assert anonimo.get("/yo", headers={"Authorization": f"Bearer {vencido}"}).status_code == 401


def test_cada_quien_ve_solo_lo_suyo(cliente):
    mio = cliente.post("/pendientes", json={"texto": "Solo mío"}).json()

    ana = TestClient(app)
    ana.post("/registro", json={"correo": "ana@ejemplo.com", "contrasena": "contrasena-de-ana"})
    token = ana.post(
        "/token", data={"username": "ana@ejemplo.com", "password": "contrasena-de-ana"}
    ).json()
    ana.headers["Authorization"] = f"Bearer {token['access_token']}"

    assert ana.get("/pendientes").json() == []
    assert ana.get(f"/pendientes/{mio['id']}").status_code == 404  # para Ana, "no existe"
    assert ana.delete(f"/pendientes/{mio['id']}").status_code == 404
    assert (
        ana.post("/pendientes", json={"texto": "Solo mío"}).status_code == 201
    )  # el suyo no choca con el mío
    assert [p["texto"] for p in cliente.get("/pendientes").json()] == ["Solo mío"]


def test_el_primero_se_queda_con_lo_de_antes():
    # Una base como la tuya en Neon: pendientes y gastos de antes, sin dueño
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        session.add(Pendiente(texto="De antes"))
        session.add(Gasto(concepto="Tacos", monto=85, categoria="comida", fecha=date(2026, 12, 1)))
        session.commit()

    def session_de_prueba():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_session] = session_de_prueba
    for correo in ("fede@ejemplo.com", "ana@ejemplo.com"):
        TestClient(app).post("/registro", json={"correo": correo, "contrasena": "contrasena123"})
    app.dependency_overrides.clear()

    with Session(engine) as session:
        fede = session.exec(select(Usuario).where(Usuario.correo == "fede@ejemplo.com")).one()
        assert [p.usuario_id for p in session.exec(select(Pendiente))] == [fede.id]
        assert [g.usuario_id for g in session.exec(select(Gasto))] == [fede.id]
        assert fede.contrasena_hash.startswith("$argon2")  # la contraseña nunca se guarda tal cual

        # 20 E1


def test_cambiar_la_contrasena(cliente):
    mala = cliente.put("/yo/contrasena", json={"actual": "no-es-esta", "nueva": "nueva-contrasena"})
    assert mala.status_code == 400

    bien = cliente.put(
        "/yo/contrasena", json={"actual": "contrasena123", "nueva": "nueva-contrasena"}
    )
    assert bien.status_code == 204
    vieja = {"username": "fede@ejemplo.com", "password": "contrasena123"}
    nueva = {"username": "fede@ejemplo.com", "password": "nueva-contrasena"}
    assert cliente.post("/token", data=vieja).status_code == 401
    assert cliente.post("/token", data=nueva).status_code == 200


# 20 E3
def test_frena_a_quien_intenta_adivinar(cliente, monkeypatch):
    fallidos = {}
    monkeypatch.setattr(
        "routers.usuarios.intentos_fallidos", fallidos
    )  # empieza limpios y no ensucia otras pruebas
    mala = {"username": "fede@ejemplo.com", "password": "no-es-esta"}
    buena = {"username": "fede@ejemplo.com", "password": "contrasena123"}

    for _ in range(5):
        assert cliente.post("/token", data=mala).status_code == 401
    assert cliente.post("/token", data=buena).status_code == 429  # ni con la buena

    # Como si ya hubieran pasado 16 minutos desde cada intento
    fallidos["fede@ejemplo.com"] = [
        cuando - timedelta(minutes=16) for cuando in fallidos["fede@ejemplo.com"]
    ]
    assert cliente.post("/token", data=buena).status_code == 200


# 20 E4
def test_borrar_la_cuenta_borra_todo_lo_tuyo_y_nada_de_otros(cliente):
    cliente.post("/pendientes", json={"texto": "Mío"})
    cliente.post(
        "/gastos",
        json={"concepto": "Tacos", "monto": 85, "categoria": "comida", "fecha": "2026-12-05"},
    )

    ana = TestClient(app)
    ana.post("/registro", json={"correo": "ana@ejemplo.com", "contrasena": "contrasena-de-ana"})
    token = ana.post(
        "/token", data={"username": "ana@ejemplo.com", "password": "contrasena-de-ana"}
    ).json()
    ana.headers["Authorization"] = f"Bearer {token['access_token']}"
    ana.post("/pendientes", json={"texto": "De Ana"})

    assert cliente.delete("/yo").status_code == 204
    assert cliente.get("/yo").status_code == 401  # tu token ya no sirve: tu cuenta no existe
    assert [p["texto"] for p in ana.get("/pendientes").json()] == ["De Ana"]  # lo de Ana, intacto


# 24 E2: las contraseñas que se adivinan en segundos no se aceptan
def test_contrasenas_faciles_no(cliente):
    for facil in ["12345678", "Password", "qwerty123"]:
        for facil in ["12345678", "Password", "qwerty123"]:
            datos = {"correo": "nuevo@ejemplo.com", "contrasena": facil}
            assert cliente.post("/registro", json=datos).status_code == 422
        cambio = {"actual": "contrasena123", "nueva": "1234567890"}
        assert cliente.put("/yo/contrasena", json=cambio).status_code == 422


# 24 E4: al cambiar la contraseña, los tokens de antes dejan de servir (y el nuevo sí)
def test_cambiar_la_contrasena_cierra_las_sesiones_de_antes(cliente):
    cambio = {"actual": "contrasena123", "nueva": "nueva-contrasena"}
    assert cliente.put("/yo/contrasena", json=cambio).status_code == 204
    assert cliente.get("/yo").status_code == 401
    datos = {"username": "fede@ejemplo.com", "password": "nueva-contrasena"}
    token = cliente.post("/token", data=datos).json()["access_token"]
    cliente.headers["Authorization"] = f"Bearer {token}"
    assert cliente.get("/yo").status_code == 200
    
# 24 E4: cerrar sesión en todos lados
def test_cerrar_sesiones_en_todos_lados(cliente):
    assert cliente.post("/yo/cerrar-sesiones").status_code == 204
    assert cliente.get("/yo").status_code == 401