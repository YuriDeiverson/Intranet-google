import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser, StaffUser, get_db
from app.models.auditoria import AuditoriaLog
from app.schemas.auditoria import AuditoriaOut

router = APIRouter(prefix="/auditoria", tags=["auditoria"])


class AuditoriaCreate(BaseModel):
    acao: str = Field(min_length=1, max_length=30)
    modulo: str = Field(min_length=1, max_length=40)
    alvo: str = ""
    resumo: str = ""
    detalhes: str | None = None


@router.get("", response_model=list[AuditoriaOut])
def list_auditoria(
    db: Annotated[Session, Depends(get_db)],
    _: StaffUser,
    modulo: str | None = None,
    ator_id: uuid.UUID | None = None,
    limite: int = Query(default=200, le=1000),
):
    stmt = select(AuditoriaLog).order_by(AuditoriaLog.criado_em.desc()).limit(limite)
    if modulo:
        stmt = stmt.where(AuditoriaLog.modulo == modulo)
    if ator_id:
        stmt = stmt.where(AuditoriaLog.ator_id == ator_id)
    return db.scalars(stmt).all()


@router.post("", response_model=AuditoriaOut, status_code=status.HTTP_201_CREATED)
def registrar_auditoria(
    payload: AuditoriaCreate,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    """Registra uma ação administrativa na trilha de auditoria."""
    log = AuditoriaLog(
        ator_id=user.id,
        ator_nome=user.nome,
        ator_role=user.role.value,
        acao=payload.acao,
        modulo=payload.modulo,
        alvo=payload.alvo,
        resumo=payload.resumo,
        detalhes=payload.detalhes,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log
