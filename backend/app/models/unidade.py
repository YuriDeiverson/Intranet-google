from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.base import TimestampMixin, UUIDPrimaryKey


class Unidade(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "unidades"

    nome: Mapped[str] = mapped_column(String(200), nullable=False, unique=True)
    estado: Mapped[str] = mapped_column(String(2), nullable=False)
    cidade: Mapped[str] = mapped_column(String(120), nullable=False)
    marca: Mapped[str | None] = mapped_column(String(60), nullable=True)
    ativa: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
