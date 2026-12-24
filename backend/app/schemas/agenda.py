import uuid
from datetime import date, datetime, time

from pydantic import BaseModel, ConfigDict

from app.models.agenda import EventCategory


class EventoBase(BaseModel):
    titulo: str
    categoria: EventCategory = EventCategory.EVENTO_INTERNO
    data: date
    hora_inicio: time | None = None
    hora_fim: time | None = None
    local: str | None = None
    unidade_id: uuid.UUID | None = None
    descricao: str | None = None
    audiencia_label: str | None = None


class EventoCreate(EventoBase):
    pass


class EventoUpdate(BaseModel):
    titulo: str | None = None
    categoria: EventCategory | None = None
    data: date | None = None
    hora_inicio: time | None = None
    hora_fim: time | None = None
    local: str | None = None
    unidade_id: uuid.UUID | None = None
    descricao: str | None = None
    audiencia_label: str | None = None


class EventoOut(EventoBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organizador_id: uuid.UUID | None = None
    created_at: datetime
    unidade_nome: str | None = None
    organizador_nome: str | None = None
    participantes_count: int = 0
    confirmado_por_mim: bool = False


class SalaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    nome: str
    unidade_id: uuid.UUID | None = None
    capacidade: int
    recursos: list = []
    unidade_nome: str | None = None


class SalaCreate(BaseModel):
    nome: str
    unidade_id: uuid.UUID | None = None
    capacidade: int = 8
    recursos: list[str] = []


class ReservaCreate(BaseModel):
    sala_id: uuid.UUID
    data: date
    hora_inicio: time
    hora_fim: time
    titulo: str


class ReservaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    sala_id: uuid.UUID
    data: date
    hora_inicio: time
    hora_fim: time
    titulo: str
    solicitante_id: uuid.UUID
    status: str
    created_at: datetime
    sala_nome: str | None = None
    solicitante_nome: str | None = None
