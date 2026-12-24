import uuid
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.deps import AdminUser, CurrentUser, DpOrAdmin, StaffUser, get_db
from app.models.agenda import (
    EventoCorporativo,
    ParticipacaoEvento,
    ReservaSala,
    SalaReuniao,
)
from app.models.usuario import UserRole
from app.schemas.agenda import (
    EventoCreate,
    EventoOut,
    EventoUpdate,
    ReservaCreate,
    ReservaOut,
    SalaCreate,
    SalaOut,
)

router = APIRouter(prefix="/agenda", tags=["agenda"])


# ---------- Eventos ----------

def _evento_out(db: Session, e: EventoCorporativo, uid: uuid.UUID) -> EventoOut:
    out = EventoOut.model_validate(e)
    out.unidade_nome = e.unidade.nome if e.unidade else None
    out.organizador_nome = e.organizador.nome if e.organizador else None
    out.participantes_count = db.scalar(
        select(func.count()).select_from(ParticipacaoEvento).where(
            ParticipacaoEvento.evento_id == e.id
        )
    ) or 0
    out.confirmado_por_mim = db.scalar(
        select(ParticipacaoEvento.id).where(
            ParticipacaoEvento.evento_id == e.id,
            ParticipacaoEvento.usuario_id == uid,
        )
    ) is not None
    return out


@router.get("/eventos", response_model=list[EventoOut])
def list_eventos(
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
    de: date | None = None,
    ate: date | None = None,
):
    stmt = select(EventoCorporativo).order_by(EventoCorporativo.data, EventoCorporativo.hora_inicio)
    if de:
        stmt = stmt.where(EventoCorporativo.data >= de)
    if ate:
        stmt = stmt.where(EventoCorporativo.data <= ate)
    eventos = db.scalars(stmt).all()
    return [_evento_out(db, e, user.id) for e in eventos]


@router.post("/eventos", response_model=EventoOut, status_code=status.HTTP_201_CREATED)
def create_evento(
    payload: EventoCreate,
    db: Annotated[Session, Depends(get_db)],
    user: StaffUser,
):
    e = EventoCorporativo(**payload.model_dump(), organizador_id=user.id)
    db.add(e)
    db.commit()
    db.refresh(e)
    return _evento_out(db, e, user.id)


@router.patch("/eventos/{evento_id}", response_model=EventoOut)
def update_evento(
    evento_id: uuid.UUID,
    payload: EventoUpdate,
    db: Annotated[Session, Depends(get_db)],
    user: StaffUser,
):
    e = db.get(EventoCorporativo, evento_id)
    if e is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Evento não encontrado")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(e, k, v)
    db.commit()
    db.refresh(e)
    return _evento_out(db, e, user.id)


@router.delete("/eventos/{evento_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_evento(
    evento_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    user: StaffUser,
):
    e = db.get(EventoCorporativo, evento_id)
    if e is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    if e.organizador_id != user.id and user.role not in (UserRole.ANALISTA_DP, UserRole.ADMINISTRADOR):
        raise HTTPException(status.HTTP_403_FORBIDDEN)
    db.delete(e)
    db.commit()


@router.post("/eventos/{evento_id}/confirmar", response_model=EventoOut)
def confirmar_evento(
    evento_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    e = db.get(EventoCorporativo, evento_id)
    if e is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    part = db.scalar(
        select(ParticipacaoEvento).where(
            ParticipacaoEvento.evento_id == e.id, ParticipacaoEvento.usuario_id == user.id
        )
    )
    if part is None:
        db.add(ParticipacaoEvento(evento_id=e.id, usuario_id=user.id, confirmado=True))
    else:
        part.confirmado = not part.confirmado
    db.commit()
    return _evento_out(db, e, user.id)


# ---------- Salas ----------

@router.get("/salas", response_model=list[SalaOut])
def list_salas(db: Annotated[Session, Depends(get_db)], _: CurrentUser):
    salas = db.scalars(select(SalaReuniao).order_by(SalaReuniao.nome)).all()
    out = []
    for s in salas:
        o = SalaOut.model_validate(s)
        o.unidade_nome = s.unidade.nome if s.unidade else None
        out.append(o)
    return out


@router.post("/salas", response_model=SalaOut, status_code=status.HTTP_201_CREATED)
def create_sala(
    payload: SalaCreate,
    db: Annotated[Session, Depends(get_db)],
    _: AdminUser,
):
    s = SalaReuniao(**payload.model_dump())
    db.add(s)
    db.commit()
    db.refresh(s)
    o = SalaOut.model_validate(s)
    o.unidade_nome = s.unidade.nome if s.unidade else None
    return o


# ---------- Reservas ----------

def _reserva_out(r: ReservaSala) -> ReservaOut:
    out = ReservaOut.model_validate(r)
    out.sala_nome = r.sala.nome if r.sala else None
    out.solicitante_nome = r.solicitante.nome if r.solicitante else None
    return out


@router.get("/reservas", response_model=list[ReservaOut])
def list_reservas(
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
    data: date | None = None,
    sala_id: uuid.UUID | None = None,
):
    stmt = select(ReservaSala).order_by(ReservaSala.data, ReservaSala.hora_inicio)
    if data:
        stmt = stmt.where(ReservaSala.data == data)
    if sala_id:
        stmt = stmt.where(ReservaSala.sala_id == sala_id)
    # Colaborador vê só as próprias; staff vê todas
    if user.role == UserRole.COLABORADOR:
        stmt = stmt.where(ReservaSala.solicitante_id == user.id)
    return [_reserva_out(r) for r in db.scalars(stmt).all()]


@router.post("/reservas", response_model=ReservaOut, status_code=status.HTTP_201_CREATED)
def create_reserva(
    payload: ReservaCreate,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    conflito = db.scalar(
        select(ReservaSala.id).where(
            ReservaSala.sala_id == payload.sala_id,
            ReservaSala.data == payload.data,
            ReservaSala.hora_inicio < payload.hora_fim,
            ReservaSala.hora_fim > payload.hora_inicio,
            ReservaSala.status.in_(["pendente", "confirmada"]),
        )
    )
    if conflito:
        raise HTTPException(status.HTTP_409_CONFLICT, "Horário já reservado nesta sala")
    r = ReservaSala(**payload.model_dump(), solicitante_id=user.id, status="pendente")
    db.add(r)
    db.commit()
    db.refresh(r)
    return _reserva_out(r)


@router.delete("/reservas/{reserva_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_reserva(
    reserva_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    r = db.get(ReservaSala, reserva_id)
    if r is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    if r.solicitante_id != user.id and user.role == UserRole.COLABORADOR:
        raise HTTPException(status.HTTP_403_FORBIDDEN)
    db.delete(r)
    db.commit()


@router.post("/reservas/{reserva_id}/aprovar", response_model=ReservaOut)
def aprovar_reserva(
    reserva_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    user: StaffUser,
):
    r = db.get(ReservaSala, reserva_id)
    if r is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    r.status = "confirmada"
    db.commit()
    db.refresh(r)
    return _reserva_out(r)
