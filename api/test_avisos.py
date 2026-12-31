# 30: las pruebas de los avisos. Ninguna manda avisos de verdad: webpush se cambia por uno de mentiras
import json
from datetime import UTC, date, datetime, timedelta
from types import SimpleNamespace

import pytest
from pywebpush import WebPushException

import push
from llave_vapid import nueva_llave

CELULAR = {
    "endpoint": "https://web.push.apple.com/celular",
    "expirationTime": None,  # el navegador lo manda; tu API lo ignora
    "keys": {"p256dh": "llave", "auth": "secreto"},
}
MAC = {**CELULAR, "endpoint": "https://fcm.googleapis.com/fcm/send/mac"}
ROBOT = {"X-Clave-Robot": "clave-del-robot"}


# Prende los avisos con llaves de prueba, y apunta en una lista lo que se habria mandado
@pytest.fixture
def mandados(monkeypatch):
    monkeypatch.setenv("VAPID_PRIVADA", nueva_llave())
    monkeypatch.setenv("CLAVE_ROBOT", "clave-del-robot")
    # 30 E4: para las pruebas siempre son las 8 de la noche, sin importar a que hora las corras
    monkeypatch.setattr("routers.avisos.hora_actual", lambda: 20)
    lista = []

    def webpush_de_mentiras(subscription_info, data, **_):
        texto = json.loads(data)["notification"]["body"]
        lista.append((subscription_info["endpoint"], texto))

    monkeypatch.setattr("push.webpush", webpush_de_mentiras)
    return lista


def test_sin_llave_los_avisos_estan_apagados(cliente, monkeypatch):
    monkeypatch.delenv("VAPID_PRIVADA", raising=False)
    assert cliente.get("/avisos/clave").status_code == 503


def test_la_clave_publica_tiene_la_forma_que_pide_el_navegador(cliente, mandados):
    clave = cliente.get("/avisos/clave").json()["clave"]
    assert len(clave) == 87  # 65 bytes en base64, sin los = del final
    assert clave.startswith("B")


def test_suscribir_dos_veces_es_un_solo_dispositivo(cliente, mandados):
    assert cliente.put("/avisos/suscripcion", json=CELULAR).status_code == 204
    assert cliente.put("/avisos/suscripcion", json=CELULAR).status_code == 204
    assert cliente.post("/avisos/prueba").json() == {"enviados": 1}
    assert mandados == [(CELULAR["endpoint"], "¡Funciona! Así te voy a recordar.")]


def test_quitar_un_dispositivo(cliente, mandados):
    cliente.put("/avisos/suscripcion", json=CELULAR)
    quitar = cliente.delete("/avisos/suscripcion", params={"endpoint": CELULAR["endpoint"]})
    assert quitar.status_code == 204
    assert cliente.post("/avisos/prueba").json() == {"enviados": 0}


@pytest.mark.parametrize(
    "endpoint",
    [
        "http://web.push.apple.com/x",  # sin https
        "https://localhost/x",
        "https://web.push.apple.com.malo.com/x",
        "https://malofcm.googleapis.com/x",
    ],
)
def test_solo_servidores_de_avisos_conocidos(cliente, endpoint):
    assert (
        cliente.put("/avisos/suscripcion", json={**CELULAR, "endpoint": endpoint}).status_code
        == 422
    )


def test_el_robot_necesita_su_clave(cliente, mandados, monkeypatch):
    assert cliente.post("/avisos/recordar").status_code == 401
    assert cliente.post("/avisos/recordar", headers={"X-Clave-Robot": "otra"}).status_code == 401
    # Si se te olvidó configurarla, una clave vacía tampoco entra
    monkeypatch.delenv("CLAVE_ROBOT")
    assert cliente.post("/avisos/recordar", headers={"X-Clave-Robot": ""}).status_code == 401


def test_recordar_cuenta_lo_que_falta(cliente, mandados):
    cliente.put("/avisos/suscripcion", json=CELULAR)
    cliente.put("/avisos/suscripcion", json=MAC)
    cliente.post("/pendientes", json={"texto": "Pagar la luz"})
    cliente.post("/pendientes", json={"texto": "Comprar pan"})
    cliente.post("/habitos", json={"nombre": "Leer"})
    hecho = cliente.post("/habitos", json={"nombre": "Correr"}).json()
    cliente.put(f"/habitos/{hecho['id']}/dias/{push.hoy()}")

    respuesta = cliente.post("/avisos/recordar", headers=ROBOT)
    assert respuesta.json() == {"personas": 1, "enviados": 2}
    assert {texto for _, texto in mandados} == {"Te faltan: 2 pendientes y 1 hábito de hoy."}


def test_si_no_falta_nada_no_molesta(cliente, mandados):
    cliente.put("/avisos/suscripcion", json=CELULAR)
    respuesta = cliente.post("/avisos/recordar", headers=ROBOT)
    assert respuesta.json() == {"personas": 0, "enviados": 0}
    assert mandados == []


def test_un_dispositivo_que_ya_no_existe_se_borra_y_los_demas_siguen(
    cliente, mandados, monkeypatch
):
    cliente.put("/avisos/suscripcion", json=CELULAR)
    cliente.put("/avisos/suscripcion", json=MAC)
    intentos = []

    def el_celular_ya_no_existe(subscription_info, **_):
        intentos.append(subscription_info["endpoint"])
        if subscription_info["endpoint"] == CELULAR["endpoint"]:
            raise WebPushException("Gone", response=SimpleNamespace(status_code=410, text=""))

    monkeypatch.setattr("push.webpush", el_celular_ya_no_existe)
    assert cliente.post("/avisos/prueba").json() == {"enviados": 1}
    assert cliente.post("/avisos/prueba").json() == {"enviados": 1}
    assert intentos.count(CELULAR["endpoint"]) == 1  # la segunda vez ya no estaba
    assert intentos.count(MAC["endpoint"]) == 2


def test_un_error_raro_no_detiene_a_los_demas(cliente, mandados, monkeypatch):
    cliente.put("/avisos/suscripcion", json=CELULAR)

    def truena(**_):
        raise IndexError("llaves mal hechas")

    monkeypatch.setattr("push.webpush", truena)
    assert cliente.post("/avisos/prueba").json() == {"enviados": 0}


def test_cerrar_sesiones_olvida_los_dispositivos(cliente, mandados):
    cliente.put("/avisos/suscripcion", json=CELULAR)
    cliente.post("/pendientes", json={"texto": "Pagar la luz"})
    cliente.post("/yo/cerrar-sesiones")
    respuesta = cliente.post("/avisos/recordar", headers=ROBOT)
    assert respuesta.json() == {"personas": 0, "enviados": 0}


def test_borrar_la_cuenta_con_dispositivos(cliente, mandados):
    cliente.put("/avisos/suscripcion", json=CELULAR)
    assert cliente.delete("/yo").status_code == 204


def test_hoy_es_el_de_hermosillo():
    # 28 de diciembre, 8:17 de la noche en Hermosillo = 29 de diciembre, 3:17 en UTC
    assert push.hoy(datetime(2026, 12, 29, 3, 17, tzinfo=UTC)) == date(2026, 12, 28)


def test_el_texto_en_singular_en_plural_y_vacio():
    assert push.texto_recordatorio(1, 0) == "Te faltan: 1 pendiente."
    assert push.texto_recordatorio(0, 2) == "Te faltan: 2 hábitos de hoy."
    assert push.texto_recordatorio(0, 0) is None


# 30 E2
@pytest.mark.parametrize(
    ("ruta", "cuerpo", "pagina"),
    [
        ("/pendientes", {"texto": "Pagar la luz"}, "pendientes"),
        ("/habitos", {"nombre": "Leer"}, "habitos"),
    ],
)
def test_al_tocarlo_abre_donde_falta_algo(cliente, mandados, monkeypatch, ruta, cuerpo, pagina):
    avisos = []
    monkeypatch.setattr(
        "push.webpush", lambda data, **_: avisos.append(json.loads(data)["notification"])
    )
    cliente.put("/avisos/suscripcion", json=CELULAR)
    cliente.post(ruta, json=cuerpo)
    cliente.post("/avisos/recordar", headers=ROBOT)

    al_tocar = avisos[0]["data"]["onActionClick"]
    assert al_tocar["default"]["url"] == pagina
    # Cada botón tiene escrito qué hace: si le falta, el botón no abre nada
    assert {boton["action"] for boton in avisos[0]["actions"]} <= al_tocar.keys()


# 30 E4
def test_la_hora_empieza_en_las_8_de_la_noche_y_se_puede_cambiar(cliente):
    assert cliente.get("/avisos/hora").json() == {"hora": 20}
    assert cliente.put("/avisos/hora", json={"hora": 7}).status_code == 200
    assert cliente.get("/avisos/hora").json() == {"hora": 7}
    assert cliente.put("/avisos/hora", json={"hora": 3}).status_code == 422


def test_avisa_desde_su_hora_y_una_sola_vez_al_dia(cliente, mandados, monkeypatch):
    cliente.put("/avisos/suscripcion", json=CELULAR)
    cliente.post("/pendientes", json={"texto": "Pagar la luz"})
    cliente.put("/avisos/hora", json={"hora": 9})

    # A las 8 todavía no. A las 9 GitHub no corrió; a las 10 sí. A las 11 ya no toca
    for hora, van in [(8, 0), (10, 1), (11, 1)]:
        monkeypatch.setattr("routers.avisos.hora_actual", lambda hora=hora: hora)
        cliente.post("/avisos/recordar", headers=ROBOT)
        assert len(mandados) == van

    # Y mañana, otra vez
    manana = push.hoy() + timedelta(days=1)
    monkeypatch.setattr("routers.avisos.hoy", lambda: manana)
    cliente.post("/avisos/recordar", headers=ROBOT)
    assert len(mandados) == 2


def test_si_no_llego_a_nadie_lo_intenta_la_siguiente_hora(cliente, mandados, monkeypatch):
    cliente.put("/avisos/suscripcion", json=CELULAR)
    cliente.post("/pendientes", json={"texto": "Pagar la luz"})

    def sin_internet(**_):
        raise ConnectionError

    with monkeypatch.context() as por_ahora:
        por_ahora.setattr("push.webpush", sin_internet)
        fallo = cliente.post("/avisos/recordar", headers=ROBOT).json()
    assert fallo == {"personas": 1, "enviados": 0}
    assert cliente.post("/avisos/recordar", headers=ROBOT).json() == {"personas": 1, "enviados": 1}
