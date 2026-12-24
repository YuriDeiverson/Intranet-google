import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import DpOrAdmin, CurrentUser, StaffUser, get_db
from app.models.campanha import SistemaCorporativo, SistemaFavorito
from app.schemas.sistema import SistemaCreate, SistemaOut, SistemaUpdate

router = APIRouter(prefix="/sistemas", tags=["sistemas"])


def _out(db: Session, s: SistemaCorporativo, uid: uuid.UUID) -> SistemaOut:
    out = SistemaOut.model_validate(s)
    out.favorito = db.get(SistemaFavorito, {"usuario_id": uid, "sistema_id": s.id}) is not None
    return out


@router.get("", response_model=list[SistemaOut])
def list_sistemas(db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    rows = db.scalars(
        select(SistemaCorporativo)
        .where(SistemaCorporativo.ativo.is_(True))
        .order_by(SistemaCorporativo.ordem, SistemaCorporativo.nome)
    ).all()
    return [_out(db, s, user.id) for s in rows]


@router.post("", response_model=SistemaOut, status_code=status.HTTP_201_CREATED)
def create_sistema(
    payload: SistemaCreate,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    s = SistemaCorporativo(**payload.model_dump())
    db.add(s)
    db.commit()
    db.refresh(s)
    return _out(db, s, s.id)


@router.patch("/{sistema_id}", response_model=SistemaOut)
def update_sistema(
    sistema_id: uuid.UUID,
    payload: SistemaUpdate,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    s = db.get(SistemaCorporativo, sistema_id)
    if s is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(s, k, v)
    db.commit()
    db.refresh(s)
    return _out(db, s, sistema_id)


@router.post("/{sistema_id}/favoritar", response_model=SistemaOut)
def toggle_favorito(
    sistema_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    s = db.get(SistemaCorporativo, sistema_id)
    if s is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    fav = db.get(SistemaFavorito, {"usuario_id": user.id, "sistema_id": s.id})
    if fav:
        db.delete(fav)
    else:
        db.add(SistemaFavorito(usuario_id=user.id, sistema_id=s.id))
    db.commit()
    return _out(db, s, user.id)


@router.post("/{sistema_id}/clique", response_model=SistemaOut)
def registrar_clique(
    sistema_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    s = db.get(SistemaCorporativo, sistema_id)
    if s is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    s.cliques += 1
    from app.models.analytics import EventoAnalytics

    db.add(EventoAnalytics(usuario_id=user.id, tipo="system_click", pagina=f"sistema:{s.id}"))
    db.commit()
    return _out(db, s, user.id)
