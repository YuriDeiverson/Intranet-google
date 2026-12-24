import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, func
from sqlalchemy import Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.base import UUIDPrimaryKey


class EventoAnalytics(UUIDPrimaryKey, Base):
    """Eventos de uso do portal (page views, cliques em sistemas, engajamento)."""

    __tablename__ = "analytics_eventos"

    usuario_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id", ondelete="SET NULL"), nullable=True
    )
    tipo: Mapped[str] = mapped_column(String(30), nullable=False)  # page_view | system_click | engajamento
    pagina: Mapped[str | None] = mapped_column(String(60), nullable=True)
    dispositivo: Mapped[str | None] = mapped_column(String(20), nullable=True)  # mobile | tablet | desktop
    duracao_seg: Mapped[int | None] = mapped_column(Integer, nullable=True)
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
