# 22: las rutas de /pendientes. Cada quien ve solo los suyos(20)
from fastapi import APIRouter, HTTPException
from sqlmodel import Session, select

from base_de_datos import SessionDep
from modelos import CambiosPendiente, NuevoPendiente, Pendiente, Usuario
from sesiones import UsuarioDep

# prefix: todas empiezan con /pendientes. Por eso abajo "" es /pendientes y "/{id}" es /pendientes/{id}
router = APIRouter(prefix="/pendientes", tags=["pendientes"])


@router.get("")
def listar(
    session: SessionDep, usuario: UsuarioDep, hecho: bool | None = None
) -> list[Pendiente]:
    # 16 E1: primero los que faltan (False va antes que True), y en orden alfabético
    consulta = (
        select(Pendiente)
        .where(Pendiente.usuario_id == usuario.id)  # 20: solo los tuyos
        .order_by(Pendiente.hecho, Pendiente.texto)
    )
    if hecho is not None:
        consulta = consulta.where(Pendiente.hecho == hecho)
    return session.exec(consulta).all()


@router.post("", status_code=201)
def crear(nuevo: NuevoPendiente, session: SessionDep, usuario: UsuarioDep) -> Pendiente:
    # No se vale repetir uno que todavía no está hecho (sin importar mayúsculas)
    consulta = select(Pendiente).where(
        Pendiente.usuario_id == usuario.id,
        Pendiente.hecho == False,
    )
    sin_hacer = session.exec(consulta).all()
    if any(p.texto.lower() == nuevo.texto.lower() for p in sin_hacer):
        raise HTTPException(status_code=409, detail="Ya tienes ese pendiente")
    pendiente = Pendiente(texto=nuevo.texto, usuario_id=usuario.id)
    session.add(pendiente)
    session.commit()
    session.refresh(pendiente)
    return pendiente


# Va ANTES de /{id}: si no, FastAPI cree que "resumen" es un id
@router.get("/resumen")
def resumen(session: SessionDep, usuario: UsuarioDep) -> dict[str, int]:
    todos = session.exec(
        select(Pendiente).where(Pendiente.usuario_id == usuario.id)
    ).all()
    hechos = sum(1 for p in todos if p.hecho)
    return {"total": len(todos), "hechos": hechos, "faltan": len(todos) - hechos}


@router.get("/{id}")
def ver(id: str, session: SessionDep, usuario: UsuarioDep) -> Pendiente:
    return buscar(session, id, usuario)


@router.patch("/{id}")
def cambiar(
    id: str, cambios: CambiosPendiente, session: SessionDep, usuario: UsuarioDep
) -> Pendiente:
    pendiente = buscar(session, id, usuario)
    # Solo lo que sí mandaron: si no mandaron "texto", el texto no cambia
    pendiente.sqlmodel_update(cambios.model_dump(exclude_unset=True))
    session.add(pendiente)
    session.commit()
    session.refresh(pendiente)
    return pendiente


# 16 E2: borra todos los hechos de una vez. También va ANTES de /{id}
@router.delete("/hechos")
def borrar_hechos(session: SessionDep, usuario: UsuarioDep) -> dict[str, int]:
    consulta = select(Pendiente).where(
        Pendiente.usuario_id == usuario.id,
        Pendiente.hecho == True,
    )
    hechos = session.exec(consulta).all()
    for pendiente in hechos:
        session.delete(pendiente)
    session.commit()
    return {"borrados": len(hechos)}


@router.delete("/{id}", status_code=204)
def borrar(id: str, session: SessionDep, usuario: UsuarioDep) -> None:
    session.delete(buscar(session, id, usuario))
    session.commit()


# Una función normal, es una ruta: la usan ver, cambiar y borrar
def buscar(session: Session, id: str, usuario: Usuario) -> Pendiente:
    pendiente = session.get(Pendiente, id)
    # 20: si es de otro usuario, para ti "no existe" (404, no 403: ni le dices que existe)
    if pendiente is None or pendiente.usuario_id != usuario.id:
        raise HTTPException(status_code=404, detail="No existe ese pendiente")
    return pendiente
