# 24: hacking ético. Ataca TU API, en TU Mac, y dice qué resistió y qué no.
# Uso (con tu API prendida, con docker compose o con uv run fastapi dev):
#   uv run python ataques.py
# Los A01, A02... son las categorías del OWASP Top 10:2025 (lección 24.2)
# Solo funciona contra localhost: atacar un sistema que no es tuyo, sin permiso, es delito.
import base64
import json
import sys
import uuid
from datetime import UTC, datetime, timedelta
from urllib.parse import urlparse

import httpx
import jwt

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000"
CONTRASENA = "contrasena-de-prueba-123"
# La clave de mentira con la que tu API firma tokens cuando no le das CLAVE_SECRETA (sesiones.py)
CLAVE_DE_MENTIRA = "solo-para-desarrollo-nunca-en-internet"

resultados = []  # (✅/❌/⚠️, nombre del ataque, qué pasó)


def anotar(resistio: bool | None, nombre: str, detalle: str) -> None:
    marca = "✅" if resistio else "❌" if resistio is False else "⚠️ "
    resultados.append((marca, nombre, detalle))


def crear_cuenta(cliente: httpx.Client, nombre: str) -> tuple[str, dict]:
    # Un correo nuevo en cada corrida, para poder correr el script las veces que quieras
    correo = f"{nombre}-{uuid.uuid4().hex[:8]}@ejemplo.com"
    cliente.post("/registro", json={"correo": correo, "contrasena": CONTRASENA})
    token = cliente.post("/token", data={"username": correo, "password": CONTRASENA})
    encabezados = {"Authorization": f"Bearer {token.json()['access_token']}"}
    return correo, encabezados


def con_token(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def base64url(datos: dict) -> str:
    texto = json.dumps(datos, separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(texto).decode().rstrip("=")


def main() -> None:
    if urlparse(BASE).hostname not in ("localhost", "127.0.0.1"):
        sys.exit("Solo ataco tu API en tu Mac (localhost). Nunca un sistema ajeno.")
    cliente = httpx.Client(base_url=BASE, timeout=30)
    print(f"Atacando {BASE} ...\n")

    # Dos cuentas: tú (el atacante) y Ana (la víctima)
    _, yo = crear_cuenta(cliente, "atacante")
    correo_ana, ana = crear_cuenta(cliente, "ana")
    ana_id = cliente.get("/yo", headers=ana).json()["id"]
    pendiente_ana = cliente.post("/pendientes", json={"texto": "Secreto de Ana"}, headers=ana)
    id_ana = pendiente_ana.json()["id"]

    # A01 · Ver, cambiar o borrar lo de otro (IDOR): pides el id de Ana con TU token
    codigos = [
        cliente.get(f"/pendientes/{id_ana}", headers=yo).status_code,
        cliente.patch(f"/pendientes/{id_ana}", json={"hecho": True}, headers=yo).status_code,
        cliente.delete(f"/pendientes/{id_ana}", headers=yo).status_code,
    ]
    anotar(
        codigos == [404, 404, 404], "Ver/cambiar/borrar lo de otro (IDOR)", f"respuestas {codigos}"
    )

    # A01 · Asignación masiva: mandas un campo que no deberías poder mandar (usuario_id)
    r = cliente.post(
        "/pendientes", json={"texto": "Te lo regalo", "usuario_id": ana_id}, headers=yo
    )
    de_ana = [p["texto"] for p in cliente.get("/pendientes", headers=ana).json()]
    anotar(
        "Te lo regalo" not in de_ana,
        "Asignación masiva (usuario_id)",
        f"{r.status_code}, ignoró el campo",
    )

    # A05 · Inyección SQL: texto que, pegado a mano en un SQL, borraría la tabla
    malo = "x'); DROP TABLE pendiente; --"
    r = cliente.post("/pendientes", json={"texto": malo}, headers=yo)
    sigue = cliente.get("/pendientes", headers=yo).status_code == 200
    guardado = r.status_code == 201 and r.json()["texto"] == malo
    anotar(
        sigue and guardado, "Inyección SQL en el texto", "se guardó como texto, la tabla sigue ahí"
    )
    r = cliente.get("/gastos", params={"mes": "2026-12' OR '1'='1"}, headers=yo)
    anotar(
        r.status_code == 422, "Inyección SQL en ?mes=", f"{r.status_code}: no pasa la validación"
    )

    # A05 · XSS: guardas HTML con JavaScript. La API lo guarda; el peligro es que el Hub lo corra
    r = cliente.post("/pendientes", json={"texto": "<img src=x onerror=alert(1)>"}, headers=yo)
    anotar(None, "XSS guardado", "la API lo guarda tal cual: ábrelo en tu Hub y mira si sale texto")

    # A07 · Tokens falsos
    sin_firma = base64url({"alg": "none", "typ": "JWT"}) + "." + base64url({"sub": ana_id}) + "."
    r = cliente.get("/yo", headers=con_token(sin_firma))
    anotar(r.status_code == 401, "Token sin firma (alg none)", f"{r.status_code}")

    otra_clave = jwt.encode(
        {"sub": ana_id, "exp": datetime.now(UTC) + timedelta(hours=1)},
        "adivina-adivinador-cual-es-la-clave",
    )
    r = cliente.get("/yo", headers=con_token(otra_clave))
    anotar(r.status_code == 401, "Token firmado con otra clave", f"{r.status_code}")

    cabeza, _, firma = yo["Authorization"].removeprefix("Bearer ").split(".")
    cambiado = cabeza + "." + base64url({"sub": ana_id, "exp": 9999999999}) + "." + firma
    r = cliente.get("/yo", headers=con_token(cambiado))
    anotar(
        r.status_code == 401,
        "Token tuyo con el id de Ana",
        f"{r.status_code}: la firma ya no cuadra",
    )

    falso = jwt.encode(
        {"sub": ana_id, "exp": datetime.now(UTC) + timedelta(hours=1)}, CLAVE_DE_MENTIRA
    )
    r = cliente.get("/pendientes", headers=con_token(falso))
    if r.status_code == 200:
        anotar(
            False,
            "Token firmado con la clave de mentira",
            "¡veo lo de Ana! Nunca sin CLAVE_SECRETA",
        )
    else:
        anotar(
            True,
            "Token firmado con la clave de mentira",
            f"{r.status_code}: usas una clave de verdad",
        )

    # A07 · Fuerza bruta: adivinar la contraseña de Ana
    codigos = [
        cliente.post("/token", data={"username": correo_ana, "password": f"intento{n}"}).status_code
        for n in range(6)
    ]
    anotar(codigos[-1] == 429, "Fuerza bruta a /token", f"respuestas {codigos}")

    # A07 · ¿Existe esta cuenta? /registro lo dice
    r = cliente.post("/registro", json={"correo": correo_ana, "contrasena": CONTRASENA})
    anotar(
        None, "¿Existe la cuenta? (/registro)", f"{r.status_code}: dice que ese correo ya existe"
    )

    # A07 · Contraseña débil
    debil = f"debil-{uuid.uuid4().hex[:8]}@ejemplo.com"
    r = cliente.post("/registro", json={"correo": debil, "contrasena": "12345678"})
    anotar(r.status_code != 201, "Contraseña 12345678", f"{r.status_code}")

    # A07 · Te roban el token y cambias tu contraseña: ¿el token robado sigue sirviendo?
    _, robado = crear_cuenta(cliente, "robado")
    cambio = {"actual": CONTRASENA, "nueva": "otra-contrasena-456"}
    cliente.put("/yo/contrasena", json=cambio, headers=robado)
    r = cliente.get("/yo", headers=robado)
    anotar(r.status_code == 401, "Token robado tras cambiar la contraseña", f"{r.status_code}")

    # A02 · Encabezados de seguridad en las respuestas
    r = cliente.get("/salud")
    faltan = [
        h
        for h in ("X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy")
        if h not in r.headers
    ]
    anotar(
        not faltan,
        "Encabezados de seguridad",
        "faltan: " + ", ".join(faltan) if faltan else "todos",
    )

    # A02 · La documentación abierta: cualquiera ve todas tus rutas
    r = cliente.get("/docs")
    anotar(None, "/docs abierto", f"{r.status_code}: útil para ti, y también para un atacante")

    print(f"{'':3} {'Ataque':42} Qué pasó")
    for marca, nombre, detalle in resultados:
        print(f"{marca} {nombre:42} {detalle}")
    vulnerables = sum(1 for m, _, _ in resultados if m == "❌")
    print(f"\n✅ resistió   ❌ vulnerable ({vulnerables})   ⚠️  revísalo tú")


if __name__ == "__main__":
    main()
