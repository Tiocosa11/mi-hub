# 22: las rutas de /inventario (21)
from datetime import date


from fastapi import APIRouter, HTTPException
from sqlmodel import Session, select

from base_de_datos import SessionDep
from modelos import Ajuste, Articulo, NuevoArticulo, Usuario
from sesiones import UsuarioDep

router = APIRouter(prefix="/inventario", tags=["inventario"])


def buscar_articulo(session: Session, id: str, usuario: Usuario) -> Articulo:
    articulo = session.get(Articulo, id)
    if articulo is None or articulo.usuario_id != usuario.id:
        raise HTTPException(status_code=404, detail="No existe ese artículo")
    return articulo


@router.get("")
def listar_articulos(session: SessionDep, usuario: UsuarioDep) -> list[Articulo]:
    consulta = (
        select(Articulo)
        .where(Articulo.usuario_id == usuario.id)
        .order_by(Articulo.nombre)
    )
    return session.exec(consulta).all()


# 21 E1: la lista del súper: lo que ya llegó a su mínimo, en orden alfabético
@router.get("/por-acabarse")
def por_acabarse(session: SessionDep, usuario: UsuarioDep) -> list[Articulo]:
    consulta = (
        select(Articulo)
        .where(Articulo.usuario_id == usuario.id, Articulo.cantidad <= Articulo.minimo)
        .order_by(Articulo.nombre)
    )
    return session.exec(consulta).all()


@router.post("", status_code=201)
def crear_articulo(
    nuevo: NuevoArticulo, session: SessionDep, usuario: UsuarioDep
) -> Articulo:
    articulo = Articulo(**nuevo.model_dump(), usuario_id=usuario.id)
    session.add(articulo)
    session.commit()
    session.refresh(articulo)
    return articulo


@router.put("/{id}")
def cambiar_articulo(
    id: str, datos: NuevoArticulo, session: SessionDep, usuario: UsuarioDep
) -> Articulo:
    articulo = buscar_articulo(session, id, usuario)
    articulo.sqlmodel_update(datos.model_dump())
    articulo.actualizado = date.today()
    session.add(articulo)
    session.commit()
    session.refresh(articulo)
    return articulo


# El +1 / -1 de la lista: la cuenta la hace la API, y nunca baja de 0
@router.patch("/{id}/ajustar")
def ajustar_articulo(
    id: str, ajuste: Ajuste, session: SessionDep, usuario: UsuarioDep
) -> Articulo:
    articulo = buscar_articulo(session, id, usuario)
    articulo.cantidad = max(0, articulo.cantidad + ajuste.cuanto)
    articulo.actualizado = date.today()
    session.add(articulo)
    session.commit()
    session.refresh(articulo)
    return articulo


@router.delete("/{id}", status_code=204)
def borrar_articulo(id: str, session: SessionDep, usuario: UsuarioDep) -> None:
    session.delete(buscar_articulo(session, id, usuario))
    session.commit()
