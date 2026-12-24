import uuid
from datetime import datetime

from sqlalchemy import DateTime, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import Uuid

from app.db.base import Base
from app.models.base import UUIDPrimaryKey


class AuditoriaLog(UUIDPrimaryKey, Base):
    """Trilha de auditoria de ações administrativas."""

    __tablename__ = "auditoria_logs"

    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    ator_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    ator_nome: Mapped[str] = mapped_column(String(200), nullable=False)
    ator_role: Mapped[str] = mapped_column(String(30), nullable=False, default="colaborador")
    acao: Mapped[str] = mapped_column(String(30), nullable=False)
    modulo: Mapped[str] = mapped_column(String(40), nullable=False)
    alvo: Mapped[str] = mapped_column(String(250), nullable=False, default="")
    resumo: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    detalhes: Mapped[str | None] = mapped_column(Text, nullable=True)
