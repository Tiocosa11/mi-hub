# 21: las pruebas de hábitos e inventario
from fastapi.testclient import TestClient

from main import app
from test_main import cliente  # noqa: F401


def test_crear_marcar_y_desmarcar_un_habito(cliente):  # noqa: F811
    creado = cliente.post("/habitos", json={"nombre": "  Leer  "})
    assert creado.status_code == 201
    habito = creado.json()
    assert habito["nombre"] == "Leer"
    assert habito["completados"] == []

    assert cliente.put(f"/habitos/{habito['id']}/dias/2026-12-14").status_code == 204
    assert (
        cliente.put(f"/habitos/{habito['id']}/dias/2026-12-14").status_code == 204
    )  # dos veces: igual
    assert cliente.put(f"/habitos/{habito['id']}/dias/2026-12-13").status_code == 204
    assert cliente.get("/habitos").json()[0]["completados"] == [
        "2026-12-13",
        "2026-12-14",
    ]

    assert cliente.delete(f"/habitos/{habito['id']}/dias/2026-12-14").status_code == 204
    assert cliente.get("/habitos").json()[0]["completados"] == ["2026-12-13"]


def test_un_dia_que_no_es_fecha_es_422(cliente):  # noqa: F811
    habito = cliente.post("/habitos", json={"nombre": "Leer"}).json()
    assert cliente.put(f"/habitos/{habito['id']}/dias/ayer").status_code == 422
    assert cliente.put(f"/habitos/{habito['id']}/dias/2026-02-30").status_code == 422


def test_renombrar_y_borrar_un_habito_con_sus_dias(cliente):  # noqa: F811
    habito = cliente.post("/habitos", json={"nombre": "Leer"}).json()
    cliente.put(f"/habitos/{habito['id']}/dias/2026-12-14")

    renombrado = cliente.patch(
        f"/habitos/{habito['id']}", json={"nombre": "Leer 20 minutos"}
    )
    assert renombrado.json()["nombre"] == "Leer 20 minutos"
    assert renombrado.json()["completados"] == ["2026-12-14"]  # sus días siguen

    assert cliente.delete(f"/habitos/{habito['id']}").status_code == 204
    assert cliente.get("/habitos").json() == []
    assert cliente.put(f"/habitos/{habito['id']}/dias/2026-12-14").status_code == 404


CAFE = {
    "nombre": "Café",
    "categoria": "despensa",
    "cantidad": 1,
    "minimo": 2,
    "ubicacion": "Alacena",
}


def test_crear_y_listar_articulos_por_nombre(cliente):  # noqa: F811
    cliente.post("/inventario", json={**CAFE, "nombre": "Pilas"})
    creado = cliente.post("/inventario", json=CAFE)
    assert creado.status_code == 201
    assert creado.json().items() >= CAFE.items()
    assert [a["nombre"] for a in cliente.get("/inventario").json()] == ["Café", "Pilas"]


def test_un_articulo_mal_hecho_es_422(cliente):  # noqa: F811
    assert cliente.post("/inventario", json={**CAFE, "cantidad": -1}).status_code == 422
    assert (
        cliente.post("/inventario", json={**CAFE, "categoria": "ropa"}).status_code
        == 422
    )
    assert (
        cliente.post("/inventario", json={**CAFE, "nombre": "x" * 41}).status_code
        == 422
    )


def test_ajustar_nunca_baja_de_cero(cliente):  # noqa: F811
    articulo = cliente.post("/inventario", json=CAFE).json()  # cantidad 1
    assert (
        cliente.patch(
            f"/inventario/{articulo['id']}/ajustar", json={"cuanto": -1}
        ).json()["cantidad"]
        == 0
    )
    assert (
        cliente.patch(
            f"/inventario/{articulo['id']}/ajustar", json={"cuanto": -1}
        ).json()["cantidad"]
        == 0
    )
    assert (
        cliente.patch(
            f"/inventario/{articulo['id']}/ajustar", json={"cuanto": 1}
        ).json()["cantidad"]
        == 1
    )


def test_cambiar_y_borrar_un_articulo(cliente):  # noqa: F811
    articulo = cliente.post("/inventario", json=CAFE).json()
    cambiado = cliente.put(
        f"/inventario/{articulo['id']}",
        json={**CAFE, "nombre": "Café de olla", "cantidad": 3},
    )
    assert cambiado.json()["nombre"] == "Café de olla"
    assert cambiado.json()["cantidad"] == 3

    assert cliente.delete(f"/inventario/{articulo['id']}").status_code == 204
    assert cliente.get("/inventario").json() == []


def test_cada_quien_sus_habitos_y_su_inventario(cliente):  # noqa: F811
    habito = cliente.post("/habitos", json={"nombre": "Leer"}).json()
    articulo = cliente.post("/inventario", json=CAFE).json()

    ana = TestClient(app)
    ana.post(
        "/registro",
        json={"correo": "ana@ejemplo.com", "contrasena": "contrasena-de-ana"},
    )
    token = ana.post(
        "/token", data={"username": "ana@ejemplo.com", "password": "contrasena-de-ana"}
    ).json()
    ana.headers["Authorization"] = f"Bearer {token['access_token']}"

    assert ana.get("/habitos").json() == []
    assert ana.get("/inventario").json() == []
    assert ana.put(f"/habitos/{habito['id']}/dias/2026-12-14").status_code == 404
    assert (
        ana.patch(
            f"/inventario/{articulo['id']}/ajustar", json={"cuanto": 5}
        ).status_code
        == 404
    )

    # 21 E3
def test_importar_habitos_con_sus_dias(cliente):  # noqa: F811
    viejos = [
        {
            "nombre": "Leer",
            "creado": "2026-11-01",
            "completados": ["2026-11-02", "2026-11-03", "2026-11-03"],
        },
        {"nombre": "Correr", "creado": "2026-11-10", "completados": []},
    ]
    respuesta = cliente.post("/habitos/importar", json=viejos)
    assert respuesta.status_code == 201

    habitos = cliente.get("/habitos").json()
    assert [(h["nombre"], h["creado"], h["completados"]) for h in habitos] == [
        (
            "Leer",
            "2026-11-01",
            ["2026-11-02", "2026-11-03"],
        ),  # el día repetido, una sola vez
        ("Correr", "2026-11-10", []),
    ]


# 21 E4
def test_resumen_de_habitos_desde_una_fecha(cliente):  # noqa: F811
    leer = cliente.post("/habitos", json={"nombre": "Leer"}).json()
    correr = cliente.post("/habitos", json={"nombre": "Correr"}).json()
    cliente.post("/habitos", json={"nombre": "Meditar"})  # sin días
    for dia in ("2026-11-30", "2026-12-01", "2026-12-02"):
        cliente.put(f"/habitos/{leer['id']}/dias/{dia}")
    cliente.put(f"/habitos/{correr['id']}/dias/2026-12-05")

    resumen = cliente.get("/habitos/resumen?desde=2026-12-01").json()
    assert resumen == [
        {"nombre": "Leer", "dias": 2},  # el 30 de noviemre no cuenta
        {"nombre": "Correr", "dias": 1},
        {"nombre": "Meditar", "dias": 0},
    ]

# 21 E1
def test_la_lista_del_super(cliente): # noqa: F811
    cliente.post("/inventario", json={**CAFE, "nombre": "Pilas", "cantidad": 2, "minimo": 2}) # justo: sí
    cliente.post("/inventario", json={**CAFE, "nombre": "Cloro", "cantidad": 5, "minimo": 1})  # no
    cliente.post("/inventario", json={**CAFE, "nombre": "Arroz", "cantidad": 0, "minimo": 1})  # sí
    
    assert [a["nombre"] for a in cliente.get("/inventario/por-acabarse").json()] == ["Arroz", "Pilas"]