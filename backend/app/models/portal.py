import uuid

from sqlalchemy import JSON, Boolean, Integer, String, Text
from sqlalchemy import Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.base import TimestampMixin, UUIDPrimaryKey


class PortalConfig(TimestampMixin, Base):
    """Configuração singleton do portal (sempre id fixo = 1)."""

    __tablename__ = "portal_config"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    nome_empresa: Mapped[str] = mapped_column(String(120), default="Grupo JRCA", nullable=False)
    nome_portal: Mapped[str] = mapped_column(String(120), default="Intranet JRCA", nullable=False)
    cor_destaque: Mapped[str] = mapped_column(String(20), default="#1e3a8a", nullable=False)

    exigir_aprovacao_posts: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    permitir_posts_sociais: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    digest_email: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    push_mobile: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    unidades: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    departamentos: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    categorias: Mapped[list] = mapped_column(JSON, default=list, nullable=False)


class WidgetHomepage(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "widgets_homepage"

    widget_id: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    titulo: Mapped[str] = mapped_column(String(120), nullable=False)
    descricao: Mapped[str | None] = mapped_column(Text, nullable=True)
    coluna: Mapped[str] = mapped_column(String(10), default="main", nullable=False)
    ativo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    ordem: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    max_itens: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    audiencia: Mapped[str] = mapped_column(String(60), default="todos", nullable=False)
