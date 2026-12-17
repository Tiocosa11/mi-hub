# 22: las rutas de /habitos (21)
from datetime import date

from fastapi import APIRouter, HTTPException
from sqlmodel import Session, and_, func, select

from base_de_datos import SessionDep
from modelos import (
    Habito,
    HabitoDia,
    HabitoImportado,
    HabitoPublico,
    NuevoHabito,
    ResumenHabito,
    Usuario,
)
from sesiones import UsuarioDep

router = APIRouter(prefix="/habitos", tags=["hábitos"])


def a_publico(habito: Habito) -> HabitoPublico:
    dias = sorted(d.dia for d in habito.dias)
    return HabitoPublico(id=habito.id, nombre=habito.nombre, creado=habito.creado, completados=dias)


def buscar_habito(session: Session, id: str, usuario: Usuario) -> Habito:
    habito = session.get(Habito, id)
    if habito is None or habito.usuario_id != usuario.id:
        raise HTTPException(status_code=404, detail="No existe ese hábito")
    return habito


@router.get("")
def listar_habitos(session: SessionDep, usuario: UsuarioDep) -> list[HabitoPublico]:
    consulta = select(Habito).where(Habito.usuario_id == usuario.id).order_by(Habito.creado)
    return [a_publico(h) for h in session.exec(consulta)]


@router.post("", status_code=201)
def crear_habito(nuevo: NuevoHabito, session: SessionDep, usuario: UsuarioDep) -> HabitoPublico:
    habito = Habito(nombre=nuevo.nombre, usuario_id=usuario.id)
    session.add(habito)
    session.commit()
    session.refresh(habito)
    return a_publico(habito)


# 21 E4: cuántos días cumpliste cada hábito desde una fecha. La cuenta la hace la base de datos:
# un JOIN junta cada hábito con sus días, y GROUP BY los cuenta por hábito
@router.get("/resumen")
def resumen_habitos(desde: date, session: SessionDep, usuario: UsuarioDep) -> list[ResumenHabito]:
    dias = func.count(HabitoDia.dia)
    # isouter: también los hábitos sin ningún día (con 0). La fecha va en el JOIN, no en el WHERE
    union = and_(HabitoDia.habito_id == Habito.id, HabitoDia.dia >= desde)
    consulta = (
        select(Habito.nombre, dias)
        .join(HabitoDia, union, isouter=True)
        .where(Habito.usuario_id == usuario.id)
        .group_by(Habito.id, Habito.nombre)
        .order_by(dias.desc(), Habito.nombre)
    )
    return [ResumenHabito(nombre=nombre, dias=total) for nombre, total in session.exec(consulta)]


# 21 E3: subir de golpe los hábitos de antes (de localStorage), con sus días
@router.post("/importar", status_code=201)
def importar_habitos(
    habitos: list[HabitoImportado], session: SessionDep, usuario: UsuarioDep
) -> list[HabitoPublico]:
    nuevos = []
    for h in habitos:
        habito = Habito(nombre=h.nombre, creado=h.creado, usuario_id=usuario.id)
        # Con la Relationship, sus días se guardan junto con él. set(): sin días repetidos
        habito.dias = [HabitoDia(dia=dia) for dia in set(h.completados)]
        session.add(habito)
        nuevos.append(habito)
    session.commit()  # un solo commit: se guardan todos, o ninguno
    for habito in nuevos:
        session.refresh(habito)
    return [a_publico(h) for h in nuevos]


@router.patch("/{id}")
def renombrar_habito(
    id: str, cambios: NuevoHabito, session: SessionDep, usuario: UsuarioDep
) -> HabitoPublico:
    habito = buscar_habito(session, id, usuario)
    habito.nombre = cambios.nombre
    session.add(habito)
    session.commit()
    session.refresh(habito)
    return a_publico(habito)


@router.delete("/{id}", status_code=204)
def borrar_habito(id: str, session: SessionDep, usuario: UsuarioDep) -> None:
    session.delete(buscar_habito(session, id, usuario))  # cascade_delete: sus días también
    session.commit()


# Marcar un día: PUT, porque hacerlo dos veces deja lo mismo (el día marcado), sin error
@router.put("/{id}/dias/{dia}", status_code=204)
def marcar_dia(id: str, dia: date, session: SessionDep, usuario: UsuarioDep) -> None:
    habito = buscar_habito(session, id, usuario)
    # la llave de dos columnas va como tupla
    if session.get(HabitoDia, (habito.id, dia)) is None:
        session.add(HabitoDia(habito_id=habito.id, dia=dia))
        session.commit()


@router.delete("/{id}/dias/{dia}", status_code=204)
def desmarcar_dia(id: str, dia: date, session: SessionDep, usuario: UsuarioDep) -> None:
    habito = buscar_habito(session, id, usuario)
    marcado = session.get(HabitoDia, (habito.id, dia))
    if marcado is not None:
        session.delete(marcado)
        session.commit()
