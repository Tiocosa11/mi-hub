# 18·E3: copia tus pendientes de tu Mac (pendientes.db) a tu API en internet.
# Uso, dentro de mi-hub/api:  uv run python copiar_a_la_nube.py https://tu-api.fastapicloud.dev
import sys

import httpx
from sqlmodel import Session, select

#Sin DATABASE_URL en tu Mac, este engine es tu pendientes.db de siempre
from base_de_datos import engine
from modelos import Pendiente


def copiar(textos: list[str], cliente) -> dict[str, int]:
    resultado = {"subidos": 0, "repetidos": 0}
    for texto in textos:
        respuesta = cliente.post("/pendientes", json={"texto": texto})
        if respuesta.status_code == 201:
            resultado["subidos"] += 1
        elif respuesta.status_code == 409:  # ya estaba allá
            resultado["repetidos"] += 1
        else:
            respuesta.raise_for_status()   # cualquier otro error: que truene y lo veas 
    return resultado


# Esto solo corre cuando ejecutas el rchivo (no cuando las pruebas lo importan)
if __name__ == "__main__":
    url_api = sys.argv[1].rstrip("/")
    with Session(engine) as session:
        sin_hacer = session.exec(select(Pendiente).where(Pendiente.hecho == False)).all()  # noqa: E712
        textos = [p.texto for p in sin_hacer]
    print(f"En tu Mac hay {len(textos)} pendientes sin hacer. Subiendo a {url_api} ...")
    with httpx.Client(base_url=url_api, timeout=30) as cliente:
        print(copiar(textos, cliente))