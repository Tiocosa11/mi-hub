# 19: las pruebas de los gastos y de las migraciones
from alembic import command
from alembic.config import Config
from sqlalchemy import inspect
from sqlmodel import Session, create_engine, select

from base_de_datos import migrar
from modelos import Pendiente
from test_main import cliente  # noqa: F401  (la fixture, como en test_copiar.py)

TACOS = {"concepto": "Tacos", "monto": 85.5, "categoria": "comida", "fecha": "2026-12-05"}



def test_crear_y_listar_gastos(cliente): #noqa: f811
    creado = cliente.post("/gastos", json=TACOS)
    assert creado.status_code == 201
    assert creado.json().items() >= TACOS.items()

    cliente.post("/gastos", json={**TACOS, "concepto": "Luz", "categoria": "servicios", "fecha": "2026-12-01"})
    # El más reciente primero
    assert [g["concepto"] for g in cliente.get("/gastos").json()] == ["Tacos", "Luz"]



def test_un_gasto_mal_hecho_es_422(cliente): #noqa:f811
    assert cliente.post("/gastos", json={**TACOS, "monto": 0}).status_code == 422
    assert cliente.post("/gastos", json={**TACOS, "categoria": "ropa"}).status_code == 422
    assert cliente.post("/gastos", json={**TACOS, "fecha": "2026-02-30"}).status_code == 422


def test_cambiar_y_borrar_un_gasto(cliente):
    gasto_id = cliente.post("/gastos", json=TACOS).json()["id"]

    cambiado = cliente.put(f"/gastos/{gasto_id}", json={**TACOS, "concepto": "Tacos al pastor", "monto": 120})
    assert cambiado.status_code == 200
    assert cambiado.json()["concepto"] == "Tacos al pastor"
    assert cambiado.json()["monto"] == 120

    assert cliente.delete(f"/gastos/{gasto_id}").status_code == 204
    assert cliente.get("/gastos").json() == []
    assert cliente.put(f"/gastos/{gasto_id}", json=TACOS).status_code == 404


# tmp_ path: una carpeta temporal que pytest crea (y borra) para cada prueba
def test_las_migraciones_crean_las_tablas(tmp_path):
    motor = create_engine(f"sqlite:///{tmp_path / 'nueva.db'}")
    migrar(motor)
    assert {"pendiente", "gasto", "alembic_version"} <= set (inspect(motor).get_table_names())


def test_las_migraciones_no_borran_lo_que_ya_estaba(tmp_path):
    # Como en Neon: la tabla pendiente como la creó create_all en el 16, con un pendiente adentro
    motor = create_engine(f"sqlite:///{tmp_path / 'vieja.db'}")
    with motor.begin() as conexion:
        conexion.exec_driver_sql(
            "CREATE TABLE pendiente (id VARCHAR NOT NULL PRIMARY KEY, texto VARCHAR(120) NOT NULL,"
            " hecho BOOLEAN NOT NULL, CREADO VARCHAR NOT NULL)"
        )
        conexion.exec_driver_sql("INSERT INTO pendiente VALUES ('p1', 'Ya estaba', 0, '2026-12-01')")


    migrar(motor)
    migrar(motor) # la segunda vez no hace nada: ya está al día
    
    with Session(motor) as session:
        assert [p.texto for p in session.exec(select(Pendiente))] == ["Ya estaba"]
    assert {"gasto", "usuario"} <= set(inspect(motor).get_table_names())

def test_los_modelos_y_las_migraciones_coinciden(tmp_path):
    # Si cambias un modelo y olvidas su migracion, esta prueba falla
    motor = create_engine(f"sqlite:///{tmp_path/ 'revisar.db'}")
    migrar(motor)
    config = Config("alembic.ini")
    with motor.begin() as conexion:
        config.attributes["conexion"] = conexion
        command.check(config)


# 19 E1
def test_filtrar_gastos_por_mes(cliente): #noqa: F811
    cliente.post("/gastos", json={**TACOS, "fecha": "2026-11-30"})
    cliente.post("/gastos", json={**TACOS, "fecha": "2026-12-01"})
    cliente.post("/gastos", json={**TACOS, "fecha": "2027-01-01"})

    assert [g["fecha"] for g in cliente.get("/gastos?mes=2026-12").json()] == ["2026-12-01"]
    assert len(cliente.get("/gastos").json()) == 3 # sin mes, todos
    assert cliente.get("/gastos?mes=2026-13").status_code == 422

# 19 E2
def test_la_nota_es_opcional(cliente): # noqa: F811
    sin_nota = cliente.post("/gastos", json = TACOS).json()
    con_nota = cliente.post("/gastos", json={**TACOS, "nota": "Con mi hermano"}).json()
    assert sin_nota["nota"] is None
    assert con_nota["nota"] == "Con mi hermano"