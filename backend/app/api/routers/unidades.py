import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import AdminUser, CurrentUser, DpOrAdmin, get_db
from app.models.unidade import Unidade
from app.schemas.usuario import UnidadeCreate, UnidadeOut

router = APIRouter(prefix="/unidades", tags=["unidades"])


@router.get("", response_model=list[UnidadeOut])
def list_unidades(
    db: Annotated[Session, Depends(get_db)],
    _: CurrentUser,
    incluir_inativas: bool = False,
):
    stmt = select(Unidade).order_by(Unidade.estado, Unidade.cidade, Unidade.nome)
    if not incluir_inativas:
        stmt = stmt.where(Unidade.ativa.is_(True))
    return db.scalars(stmt).all()


@router.post("", response_model=UnidadeOut, status_code=status.HTTP_201_CREATED)
def create_unidade(payload: UnidadeCreate, db: Annotated[Session, Depends(get_db)], _: AdminUser):
    unidade = Unidade(**payload.model_dump())
    db.add(unidade)
    db.commit()
    db.refresh(unidade)
    return unidade


@router.patch("/{unidade_id}", response_model=UnidadeOut)
def update_unidade(
    unidade_id: uuid.UUID,
    payload: UnidadeCreate,
    db: Annotated[Session, Depends(get_db)],
    _: AdminUser,
):
    unidade = db.get(Unidade, unidade_id)
    if unidade is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Unidade não encontrada")
    for k, v in payload.model_dump().items():
        setattr(unidade, k, v)
    db.commit()
    db.refresh(unidade)
    return unidade
