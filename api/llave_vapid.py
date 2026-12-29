# 30: fabrica la llave con la que tu API firma los avisos (VAPID). Se corre UNA sola vez.
# Solo hace la parte privada: la pública se calcula a partir de ella (push.py)
from cryptography.hazmat.primitives.serialization import Encoding, NoEncryption, PrivateFormat
from py_vapid import Vapid
from py_vapid.utils import b64urlencode


def nueva_llave() -> str:
    vapid = Vapid()
    vapid.generate_keys()
    return b64urlencode(
        vapid.private_key.private_bytes(Encoding.DER, PrivateFormat.PKCS8, NoEncryption())
    )


# Solo si lo corres tú (uv run python llave_vapid.py), no cuando lo importan las pruebas
if __name__ == "__main__":
    print(nueva_llave())
