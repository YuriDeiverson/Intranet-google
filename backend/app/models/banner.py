import uuid
from datetime import date

from sqlalchemy import Boolean, Date, ForeignKey, Integer, String, Text
from sqlalchemy import Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.base import TimestampMixin, UUIDPrimaryKey


class Banner(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "banners"

    titulo: Mapped[str] = mapped_column(String(200), nullable=False)
    descricao: Mapped[str | None] = mapped_column(Text, nullable=True)
    imagem_url: Mapped[str] = mapped_column(String(500), nullable=False)
    imagem_tablet_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    imagem_mobile_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    rotulo_link: Mapped[str | None] = mapped_column(String(100), nullable=True)
    pagina_alvo: Mapped[str] = mapped_column(String(40), default="inicio", nullable=False)
    inicio: Mapped[date | None] = mapped_column(Date, nullable=True)
    fim: Mapped[date | None] = mapped_column(Date, nullable=True)
    ativo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    ordem: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
