# 22: las sesiones (contraseñas y tokens). Lo que usan las rutas es UsuarioDep"
import os
from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from pwdlib import PasswordHash

from base_de_datos import SessionDep
from modelos import Usuario

# La clave con la que la API firma los tokens. En FastAPI Cloud es un secreto;
# en tu Mac y en las pruebas, una de mentiras
CLAVE_SECRETA = os.environ.get("CLAVE_SECRETA", "solo-para-desarrollo-nunca-en-internet")
if "DATABASE_URL" in os.environ and "CLAVE_SECRETA" not in os.environ:
    # En internet, sin clave de verdad cualquiera podria fabricar tokens: mejor no arrancar
    raise RuntimeError("Falta la variable de entorno CLAVE_SECRETA")
ALGORITMO = "HS256"
DURACION_TOKEN = timedelta(days=7)

hasher = PasswordHash.recommended()  # Argon2: lento a propósito, para que adivinar cueste mucho
HASH_DE_MENTIRA = hasher.hash("contrasena-de-mentira")
oauth2 = OAuth2PasswordBearer(tokenUrl="token")  # el token llega en "Authorization: Bearer..."


# 24 E4: el token también lleva "v", la version de sesión del usuario cuando entró
def crear_token(usuario: Usuario) -> str:
    vence = datetime.now(UTC) + DURACION_TOKEN
    datos = {"sub": usuario.id, "v": usuario.version_sesion, "exp": vence}
    return jwt.encode(datos, CLAVE_SECRETA, algorithm=ALGORITMO)


# La dependencia que protege una ruta: si el token no sirve, 401 y la ruta ni corre
def usuario_actual(token: Annotated[str, Depends(oauth2)], session: SessionDep) -> Usuario:
    no_autorizado = HTTPException(
        status_code=401,
        detail="Necesitas iniciar sesión",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        # decode revisa la firma y que no haya vencido
        datos = jwt.decode(token, CLAVE_SECRETA, algorithms=[ALGORITMO])
        usuario = session.get(Usuario, datos["sub"])
    except (jwt.InvalidTokenError, KeyError):
        raise no_autorizado
    # 24 E4: un token de antes de cambiar la contraseña (o de cerrar sesiones) ya no sirve.
    # Los token que no traen "v" cuentan como 0
    if usuario is None or datos.get("v", 0) != usuario.version_sesion:
        raise no_autorizado
    return usuario


# "Dame el usuario que hizo la petición": cualquier ruta que lo pida queda protegida
UsuarioDep = Annotated[Usuario, Depends(usuario_actual)]
