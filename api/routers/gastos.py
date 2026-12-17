# 22: las rutas de /gastos (19). Cada quien ve solo los suyos (20)
from datetime import date
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query
from sqlmodel import Session, select

from base_de_datos import SessionDep
from modelos import Gasto, NuevoGasto, Usuario
from sesiones import UsuarioDep

router = APIRouter(prefix="/gastos", tags=["gastos"])


@router.get("")
def listar_gastos(
    session: SessionDep,
    usuario: UsuarioDep,
    mes: Annotated[str | None, Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")] = None,
) -> list[Gasto]:
    # los más recientes primero
    consulta = select(Gasto).where(Gasto.usuario_id == usuario.id).order_by(Gasto.fecha.desc())
    if mes is not None:
        inicio = date.fromisoformat(mes + "-01")
        # El día 1 del mes siguiente (diciembre + 1 = enero del año que sigue)
        if inicio.month == 12:
            fin = date(inicio.year + 1, 1, 1)
        else:
            fin = date(inicio.year, inicio.month + 1, 1)
        consulta = consulta.where(Gasto.fecha >= inicio, Gasto.fecha < fin)
    return session.exec(consulta).all()


@router.post("", status_code=201)
def crear_gasto(nuevo: NuevoGasto, session: SessionDep, usuario: UsuarioDep) -> Gasto:
    gasto = Gasto(**nuevo.model_dump(), usuario_id=usuario.id)
    session.add(gasto)
    session.commit()
    session.refresh(gasto)
    return gasto


# PUT: el Hub manda el gasto completo (concepto, monto, categoría y fecha), no solo lo que cambió
@router.put("/{id}")
def cambiar_gasto(id: str, datos: NuevoGasto, session: SessionDep, usuario: UsuarioDep) -> Gasto:
    gasto = buscar_gasto(session, id, usuario)
    gasto.sqlmodel_update(datos.model_dump(exclude_unset=True))  # lo que no mandaron, no se toca
    session.add(gasto)
    session.commit()
    session.refresh(gasto)
    return gasto


@router.delete("/{id}", status_code=204)
def borrar_gasto(id: str, session: SessionDep, usuario: UsuarioDep) -> None:
    session.delete(buscar_gasto(session, id, usuario))
    session.commit()


def buscar_gasto(session: Session, id: str, usuario: Usuario) -> Gasto:
    gasto = session.get(Gasto, id)
    if gasto is None or gasto.usuario_id != usuario.id:
        raise HTTPException(status_code=404, detail="No existe ese gasto")
    return gasto
