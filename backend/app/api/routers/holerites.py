import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser, DpOrAdmin, StaffUser, get_db
from app.models.holerite import Holerite
from app.models.publicacao import ConfirmacaoEntidade, ConfirmacaoLeitura
from app.schemas.holerite import HoleriteCreate, HoleriteOut, HoleriteUpdate
from app.services.serialize import holerite_out

router = APIRouter(prefix="/holerites", tags=["holerites"])


def _get_or_404(db: Session, hid: uuid.UUID) -> Holerite:
    h = db.get(Holerite, hid)
    if h is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Holerite não encontrado")
    return h


@router.get("", response_model=list[HoleriteOut])
def list_holerites(
    db: Annotated[Session, Depends(get_db)],
    user: StaffUser,
    usuario_id: uuid.UUID | None = None,
    competencia: str | None = None,
):
    """DP/Admin listam todos; gestor lista os da própria equipe/unidade."""
    stmt = select(Holerite).order_by(Holerite.competencia.desc())
    if usuario_id:
        stmt = stmt.where(Holerite.usuario_id == usuario_id)
    elif user.role.value == "gestor":
        from app.models.usuario import Usuario

        ids = db.scalars(
            select(Usuario.id).where(
                (Usuario.gestor_id == user.id) | (Usuario.unidade_id == user.unidade_id)
            )
        ).all()
        stmt = stmt.where(Holerite.usuario_id.in_(ids))
    if competencia:
        stmt = stmt.where(Holerite.competencia == competencia)
    return [holerite_out(db, h, user.id) for h in db.scalars(stmt).all()]


@router.get("/meus", response_model=list[HoleriteOut])
def meus_holerites(db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    rows = db.scalars(
        select(Holerite)
        .where(Holerite.usuario_id == user.id)
        .order_by(Holerite.competencia.desc())
    ).all()
    return [holerite_out(db, h, user.id) for h in rows]


@router.post("", response_model=HoleriteOut, status_code=status.HTTP_201_CREATED)
def create_holerite(
    payload: HoleriteCreate,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    h = Holerite(**payload.model_dump())
    db.add(h)
    db.commit()
    db.refresh(h)
    return holerite_out(db, h)


@router.patch("/{holerite_id}", response_model=HoleriteOut)
def update_holerite(
    holerite_id: uuid.UUID,
    payload: HoleriteUpdate,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    h = _get_or_404(db, holerite_id)
    for campo, valor in payload.model_dump(exclude_unset=True).items():
        setattr(h, campo, valor)
    db.commit()
    db.refresh(h)
    return holerite_out(db, h)


@router.delete("/{holerite_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_holerite(
    holerite_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    h = _get_or_404(db, holerite_id)
    db.delete(h)
    db.commit()


@router.post("/{holerite_id}/confirmar-leitura", response_model=HoleriteOut)
def confirmar_leitura(
    holerite_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    h = _get_or_404(db, holerite_id)
    if h.usuario_id != user.id and user.role.value not in ("analista_dp", "administrador", "gestor"):
        raise HTTPException(status.HTTP_403_FORBIDDEN)
    existe = db.scalar(
        select(ConfirmacaoLeitura).where(
            ConfirmacaoLeitura.entidade == ConfirmacaoEntidade.HOLERITE,
            ConfirmacaoLeitura.entidade_id == h.id,
            ConfirmacaoLeitura.usuario_id == user.id,
        )
    )
    if existe is None:
        db.add(
            ConfirmacaoLeitura(
                entidade=ConfirmacaoEntidade.HOLERITE,
                entidade_id=h.id,
                usuario_id=user.id,
            )
        )
        db.commit()
    return holerite_out(db, h, user.id)
