# 22: las rutas de las cuentas: registro, entrar (/token) y todo lo de /yo
from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import select

from base_de_datos import SessionDep
from modelos import (
    Articulo,
    CambioContrasena,
    Gasto,
    Habito,
    NuevoUsuario,
    Pendiente,
    Usuario,
    UsuarioPublico,
)
from push import olvidar_dispositivos  # 30
from sesiones import HASH_DE_MENTIRA, UsuarioDep, crear_token, hasher

# Sin prefix, estas rutas no empiezan igual (/registro, /token, /yo). tags: el grupo en /docs
router = APIRouter(tags=["usuarios"])


# 20: crear una cuenta
@router.post("/registro", status_code=201)
def registrarse(nuevo: NuevoUsuario, session: SessionDep) -> UsuarioPublico:
    correo = nuevo.correo.lower()
    if session.exec(select(Usuario).where(Usuario.correo == correo)).first() is not None:
        raise HTTPException(status_code=409, detail="Ya hay una cuenta con ese correo")
    es_el_primero = session.exec(select(Usuario)).first() is None
    usuario = Usuario(correo=correo, contrasena_hash=hasher.hash(nuevo.contrasena))
    session.add(usuario)
    if es_el_primero:
        # El primer usuario se queda con los pendientes y gastos de antes, que no tenían dueño
        for pendiente in session.exec(select(Pendiente).where(Pendiente.usuario_id == None)):
            pendiente.usuario_id = usuario.id
        for gasto in session.exec(select(Gasto).where(Gasto.usuario_id == None)):
            gasto.usuario_id = usuario.id
    session.commit()
    session.refresh(usuario)
    return usuario  # el -> UsuarioPublico hace que solo salgan id y correo


# 20 E3: frenar a quien intenta adivinar una contraseña. Por corre: con 5 intentos
# fallidos en 15 minutos, ya no deja probar más (429) hasta que pasen esos 15 minutos
MAX_INTENTOS = 5
VENTANA = timedelta(minutes=15)
intentos_fallidos: dict[str, list[datetime]] = {}


def demasiados_intentos(correo: str) -> bool:
    hace_poco = datetime.now(UTC) - VENTANA
    recientes = [cuando for cuando in intentos_fallidos.get(correo, []) if cuando > hace_poco]
    intentos_fallidos[correo] = recientes  # de paso, olvida los viejos
    return len(recientes) >= MAX_INTENTOS


# 20: entrar. OAuth2 manda los Datos como formulario: username (tu correo) y password
@router.post("/token")
def entrar(
    datos: Annotated[OAuth2PasswordRequestForm, Depends()], session: SessionDep
) -> dict[str, str]:
    correo = datos.username.lower()
    if demasiados_intentos(correo):
        raise HTTPException(status_code=429, detail="demasiados intentos. Espera unos minutos.")
    usuario = session.exec(select(Usuario).where(Usuario.correo == correo)).first()
    if usuario is None:
        hasher.verify(datos.password, HASH_DE_MENTIRA)  # tarda lo mismo exista o no el correo
        correcta = False
    else:
        correcta = hasher.verify(datos.password, usuario.contrasena_hash)
    if not correcta:
        intentos_fallidos.setdefault(correo, []).append(datetime.now(UTC))
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")
    intentos_fallidos.pop(correo, None)  # entró: se borra su cuenta de fallos
    return {"access_token": crear_token(usuario), "token_type": "bearer"}


# 20: ¿quién soy? (con el token)
@router.get("/yo")
def yo(usuario: UsuarioDep) -> UsuarioPublico:
    return usuario


# 20 E4: borrar tu cuenta, con todo lo tuyo. No se puede deshacer
@router.delete("/yo", status_code=204)
def borrar_cuenta(session: SessionDep, usuario: UsuarioDep) -> None:
    for pendiente in session.exec(select(Pendiente).where(Pendiente.usuario_id == usuario.id)):
        session.delete(pendiente)
    for gasto in session.exec(select(Gasto).where(Gasto.usuario_id == usuario.id)):
        session.delete(gasto)
    for habito in session.exec(select(Habito).where(Habito.usuario_id == usuario.id)):
        session.delete(habito)
    for articulo in session.exec(select(Articulo).where(Articulo.usuario_id == usuario.id)):
        session.delete(articulo)
    olvidar_dispositivos(session, usuario.id)  # 30
    session.delete(usuario)  # al final: todo lo de arriba apuntaba a él
    session.commit()


# 20 E1: cambiar la contraseña. Pide la actual: si alguien agarra tu sesión abierta, no puede
@router.put("/yo/contrasena", status_code=204)
def cambiar_contrasena(datos: CambioContrasena, session: SessionDep, usuario: UsuarioDep) -> None:
    if not hasher.verify(datos.actual, usuario.contrasena_hash):
        raise HTTPException(status_code=400, detail="La contraseña actual no es correcta")
    usuario.contrasena_hash = hasher.hash(datos.nueva)
    usuario.version_sesion += 1  # 24 E4: los tokens de antes dejan de servir
    olvidar_dispositivos(session, usuario.id)  # 30: ni reciben avisos
    session.add(usuario)
    session.commit()


# 24 E4: cerrar sesión en todos lados (perdiste el celular, o crees que alguien tiene tu token)
@router.post("/yo/cerrar-sesiones", status_code=204)
def cerrar_sesiones(session: SessionDep, usuario: UsuarioDep) -> None:
    usuario.version_sesion += 1
    olvidar_dispositivos(session, usuario.id)  # 30: el celular perdido ya no recibe avisos
    session.add(usuario)
    session.commit()
