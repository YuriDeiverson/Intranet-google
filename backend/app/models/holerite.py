import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Date, DateTime, ForeignKey, Numeric, String, func
from sqlalchemy import Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.base import TimestampMixin, UUIDPrimaryKey


class Holerite(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "holerites"

    usuario_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id"), nullable=False
    )
    competencia: Mapped[str] = mapped_column(String(7), nullable=False)  # YYYY-MM
    valor_liquido: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    arquivo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    emitido_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    usuario = relationship("Usuario", lazy="joined")
