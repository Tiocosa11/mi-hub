# 30: las rutas de /avisos: apuntar y borrar dispositivos, y mandarles avisos
import os
import secrets
from typing import Annotated

from fastapi import APIRouter, Header, HTTPException
from sqlmodel import Session, func, select

from base_de_datos import SessionDep
from modelos import Habito, HabitoDia, NuevaSuscripcion, Pendiente, Suscripcion
from push import enviar, hoy, llave_privada, llave_publica, servidor_conocido, texto_recordatorio
from sesiones import UsuarioDep

router = APIRouter(prefix="/avisos", tags=["avisos"])


def privada_o_503() -> str:
    privada = llave_privada()
    if privada is None:
        raise HTTPException(status_code=503, detail="Los avisos no están configurados")
    return privada


# La llave pública: tu Hub la necesita para pedirle la suscripción al navegador
@router.get("/clave")
def clave() -> dict[str, str]:
    return {"clave": llave_publica(privada_o_503())}


# Apunta este dispositivo. PUT: si ya estaba, queda igual (o pasa a ser tuyo, si cambiaste de cuenta)
@router.put("/suscripcion", status_code=204)
def suscribir(nueva: NuevaSuscripcion, session: SessionDep, usuario: UsuarioDep) -> None:
    if not servidor_conocido(nueva.endpoint):
        raise HTTPException(status_code=422, detail="Ese servidor de avisos no se conoce")
    consulta = select(Suscripcion).where(Suscripcion.endpoint == nueva.endpoint)
    suscripcion = session.exec(consulta).first() or Suscripcion(endpoint=nueva.endpoint)
    suscripcion.p256dh = nueva.keys.p256dh
    suscripcion.auth = nueva.keys.auth
    suscripcion.usuario_id = usuario.id
    session.add(suscripcion)
    session.commit()


# Borra este dispositivo: DELETE /avisos/suscripcion?endpoint=https://…
@router.delete("/suscripcion", status_code=204)
def desuscribir(endpoint: str, session: SessionDep, usuario: UsuarioDep) -> None:
    consulta = select(Suscripcion).where(
        Suscripcion.endpoint == endpoint, Suscripcion.usuario_id == usuario.id
    )
    suscripcion = session.exec(consulta).first()
    if suscripcion is not None:
        session.delete(suscripcion)
        session.commit()


# Manda el mismo texto a todos los dispositivos de alguien, y borra los que ya no existen
def avisar(session: Session, usuario_id: str, texto: str, privada: str, url: str = "./") -> int:
    enviados = 0
    consulta = select(Suscripcion).where(Suscripcion.usuario_id == usuario_id)
    for suscripcion in session.exec(consulta).all():
        resultado = enviar(suscripcion, texto, privada, url)
        if resultado == "ok":
            enviados += 1
        elif resultado == "vencida":
            session.delete(suscripcion)
    session.commit()
    return enviados


# El botón "Mandar uno de prueba" de Ajustes: solo a TUS dispositivos
@router.post("/prueba")
def probar(session: SessionDep, usuario: UsuarioDep) -> dict[str, int]:
    privada = privada_o_503()
    return {"enviados": avisar(session, usuario.id, "¡Funciona! Así te voy a recordar.", privada)}


# La llama el robot una vez al día. No hay usuario que inicie sesión: se identifica con su clave
@router.post("/recordar")
def recordar(session: SessionDep, x_clave_robot: Annotated[str, Header()] = "") -> dict[str, int]:
    clave_robot = os.environ.get("CLAVE_ROBOT", "")
    # Sin clave configurada, nadie pasa. compare_digest tarda lo mismo acierte o no (20)
    if not clave_robot or not secrets.compare_digest(x_clave_robot.encode(), clave_robot.encode()):
        raise HTTPException(status_code=401, detail="Solo el robot puede hacer esto")
    privada = privada_o_503()

    personas = enviados = 0
    for usuario_id in session.exec(select(Suscripcion.usuario_id).distinct()).all():
        pendientes, habitos = lo_que_falta(session, usuario_id)
        texto = texto_recordatorio(pendientes, habitos)
        if texto is not None:
            personas += 1
            # 30 E2: al tocarlo, a donde haya algo que hacer
            url = "pendientes" if pendientes > 0 else "habitos"
            enviados += avisar(session, usuario_id, texto, privada, url)
    return {"personas": personas, "enviados": enviados}


# Cuántos pendientes sin hacer, y cuántos hábitos sin marcar hoy
def lo_que_falta(session: Session, usuario_id: str) -> tuple[int, int]:
    pendientes = session.exec(
        select(func.count()).where(Pendiente.usuario_id == usuario_id, Pendiente.hecho == False)
    ).one()
    hechos_hoy = select(HabitoDia.habito_id).where(HabitoDia.dia == hoy())
    habitos = session.exec(
        select(func.count()).where(Habito.usuario_id == usuario_id, Habito.id.not_in(hechos_hoy))
    ).one()
    return pendientes, habitos
