import enum
import uuid
from datetime import date, time

from sqlalchemy import JSON, Boolean, Date, Enum, ForeignKey, Integer, String, Text, Time
from sqlalchemy import Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.base import TimestampMixin, UUIDPrimaryKey


class EventCategory(str, enum.Enum):
    TREINAMENTO = "Treinamento"
    CAMPANHA = "Campanha"
    REUNIAO = "Reunião"
    EVENTO_INTERNO = "Evento Interno"
    DATA_COMEMORATIVA = "Data Comemorativa"


class EventoCorporativo(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "eventos_corporativos"

    titulo: Mapped[str] = mapped_column(String(250), nullable=False)
    categoria: Mapped[EventCategory] = mapped_column(
        Enum(EventCategory, native_enum=False, length=30), nullable=False, default=EventCategory.EVENTO_INTERNO
    )
    data: Mapped[date] = mapped_column(Date, nullable=False)
    hora_inicio: Mapped[time | None] = mapped_column(Time, nullable=True)
    hora_fim: Mapped[time | None] = mapped_column(Time, nullable=True)
    local: Mapped[str | None] = mapped_column(String(200), nullable=True)

    unidade_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("unidades.id"), nullable=True
    )
    organizador_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id"), nullable=True
    )
    descricao: Mapped[str | None] = mapped_column(Text, nullable=True)
    audiencia_label: Mapped[str | None] = mapped_column(String(200), nullable=True)

    unidade = relationship("Unidade", lazy="joined")
    organizador = relationship("Usuario", lazy="joined")


class SalaReuniao(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "salas_reuniao"

    nome: Mapped[str] = mapped_column(String(120), nullable=False)
    unidade_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("unidades.id"), nullable=True
    )
    capacidade: Mapped[int] = mapped_column(Integer, default=8, nullable=False)
    recursos: Mapped[list] = mapped_column(JSON, default=list, nullable=False)

    unidade = relationship("Unidade", lazy="joined")


class ReservaSala(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "reservas_sala"

    sala_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("salas_reuniao.id"), nullable=False
    )
    data: Mapped[date] = mapped_column(Date, nullable=False)
    hora_inicio: Mapped[time] = mapped_column(Time, nullable=False)
    hora_fim: Mapped[time] = mapped_column(Time, nullable=False)
    titulo: Mapped[str] = mapped_column(String(200), nullable=False)
    solicitante_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id"), nullable=False
    )
    status: Mapped[str] = mapped_column(String(20), default="pendente", nullable=False)

    sala = relationship("SalaReuniao", lazy="joined")
    solicitante = relationship("Usuario", lazy="joined")


class ParticipacaoEvento(UUIDPrimaryKey, Base):
    __tablename__ = "participacoes_evento"

    evento_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("eventos_corporativos.id", ondelete="CASCADE"), nullable=False
    )
    usuario_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False
    )
    confirmado: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
