import uuid

from sqlalchemy import Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.base import TimestampMixin, UUIDPrimaryKey


class FeedTopic(UUIDPrimaryKey, TimestampMixin, Base):
    """Tópico/hashtag temático do feed social (ex.: #CarnavalJRCA2027)."""

    __tablename__ = "feed_topics"

    label: Mapped[str] = mapped_column(String(120), nullable=False)
    hashtag: Mapped[str] = mapped_column(String(80), nullable=False, unique=True)
    descricao: Mapped[str | None] = mapped_column(Text, nullable=True)
    cor: Mapped[str] = mapped_column(String(40), default="blue", nullable=False)
    ativo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    criado_por_dp: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
