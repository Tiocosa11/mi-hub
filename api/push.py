# 30: mandar avisos (web push). Las rutas viven en routers/avisos.py; aquí, cómo se arma y se manda
import json
import logging
import os
from datetime import UTC, date, datetime
from typing import Literal
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
from py_vapid import Vapid
from py_vapid.utils import b64urlencode
from pywebpush import WebPushException, webpush
from sqlmodel import Session, select

from modelos import Suscripcion

registro = logging.getLogger(__name__)

# Quién manda los avisos: si algo sale mal, Google o Apple saben a quién buscar
CONTACTO = "https://tiocosa11.github.io"

# Los servidores de avisos de Chrome, Safari, Firefox y Edge. Tu API solo le manda a estos:
# si aceptara cualquier dirección, alguien podría usarla para hacer peticiones a donde quisiera (SSRF)
SERVIDORES = (
    "fcm.googleapis.com",
    "push.apple.com",
    "push.services.mozilla.com",
    "notify.windows.com",
)


def servidor_conocido(endpoint: str) -> bool:
    partes = urlsplit(endpoint)
    host = partes.hostname or ""
    # El punto importa: "x.push.apple.com" sí, "malo-push.apple.com.otro.com" no
    return partes.scheme == "https" and any(
        host == servidor or host.endswith(f".{servidor}") for servidor in SERVIDORES
    )


# La privada es un secreto de FastAPI Cloud. Sin ella, los avisos están apagados y lo demás funciona
def llave_privada() -> str | None:
    return os.environ.get("VAPID_PRIVADA")


# La pública sale de la privada. No es secreta: tu Hub se la da al navegador al suscribirse
def llave_publica(privada: str) -> str:
    punto = Vapid.from_string(privada).public_key.public_bytes(
        Encoding.X962, PublicFormat.UncompressedPoint
    )
    return b64urlencode(punto)


# Manda UN aviso a UN dispositivo. "vencida": esa suscripción ya no existe, hay que borrarla
# url: qué página abre al tocarlo, relativa a tu Hub ("./" es Inicio)
def enviar(
    suscripcion: Suscripcion, texto: str, privada: str, url: str = "./"
) -> Literal["ok", "vencida", "fallo"]:
    # La forma que entiende el service worker de Angular
    aviso = {
        "notification": {
            "title": "Mi Hub",
            "body": texto,
            "icon": "icons/icon-192x192.png",
            "tag": "recordatorio",  # si ya había uno, lo reemplaza: no se juntan
            "renotify": True,  # y aunque lo reemplace, que vuelva a sonar
            # 30 E2: los botones del aviso. Safari no los enseña: ahí queda tocar el aviso
            "actions": [
                {"action": "pendientes", "title": "Pendientes"},
                {"action": "habitos", "title": "Hábitos"},
            ],
            "data": {
                "onActionClick": {
                    "default": {"operation": "navigateLastFocusedOrOpen", "url": url},
                    "pendientes": {"operation": "navigateLastFocusedOrOpen", "url": "pendientes"},
                    "habitos": {"operation": "navigateLastFocusedOrOpen", "url": "habitos"},
                }
            },
        }
    }
    try:
        webpush(
            subscription_info={
                "endpoint": suscripcion.endpoint,
                "keys": {"p256dh": suscripcion.p256dh, "auth": suscripcion.auth},
            },
            data=json.dumps(aviso),
            vapid_private_key=privada,
            vapid_claims={"sub": CONTACTO},  # uno nuevo cada vez: webpush le agrega cosas
            ttl=4 * 60 * 60,  # si el celular está apagado, inténtalo 4 horas; después ya no sirve
            timeout=10,
        )
        return "ok"
    except WebPushException as error:
        if error.status_code in (404, 410):
            return "vencida"
        registro.warning("No se pudo mandar un aviso: %s", error.status_code)
        return "fallo"
    except Exception as error:  # noqa: BLE001 (a propósito)
        # Sin internet, llaves mal hechas… lo que sea: que un dispositivo no detenga a los demás
        registro.warning("No se pudo mandar un aviso: %s", type(error).__name__)
        return "fallo"


# El servidor vive en UTC: a las 8 de la noche en Hermosillo, para él ya es mañana
def hoy(ahora: datetime | None = None) -> date:
    return (ahora or datetime.now(UTC)).astimezone(ZoneInfo("America/Hermosillo")).date()


# 30 E4: a que hora es en Hermosilo (0 a 23)
def hora_actual() -> int:
    return datetime.now(ZoneInfo("America/Hermosillo")).hour


# Solo cuántos, no cuáles: un aviso se ve en la pantalla bloqueada. None: no hay nada que recordar
def texto_recordatorio(pendientes: int, habitos: int) -> str | None:
    partes = []
    if pendientes > 0:
        partes.append(f"{pendientes} pendiente{'s' if pendientes > 1 else ''}")
    if habitos > 0:
        partes.append(f"{habitos} hábito{'s' if habitos > 1 else ''} de hoy")
    return f"Te faltan: {' y '.join(partes)}." if partes else None


# Olvida todos los dispositivos de alguien (al borrar su cuenta o cerrar sus sesiones). Sin commit:
# lo hace quien la llama, junto con lo demás
def olvidar_dispositivos(session: Session, usuario_id: str) -> None:
    for suscripcion in session.exec(
        select(Suscripcion).where(Suscripcion.usuario_id == usuario_id)
    ):
        session.delete(suscripcion)
