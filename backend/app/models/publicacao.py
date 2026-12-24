import enum
import uuid
from datetime import datetime

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy import Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.base import TimestampMixin, UUIDPrimaryKey


class PublicationKind(str, enum.Enum):
    MURAL = "mural"
    SOCIAL = "social"


class PublicationStatus(str, enum.Enum):
    RASCUNHO = "rascunho"
    AGUARDANDO_APROVACAO = "aguardando_aprovacao"
    AGENDADO = "agendado"
    PUBLICADO = "publicado"
    ARQUIVADO = "arquivado"


class PublicationPriority(str, enum.Enum):
    NORMAL = "normal"
    ALTA = "alta"
    URGENTE = "urgente"


class ConfirmacaoEntidade(str, enum.Enum):
    PUBLICACAO = "publicacao"
    DOCUMENTO = "documento"
    HOLERITE = "holerite"


class Publicacao(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "publicacoes"

    titulo: Mapped[str] = mapped_column(String(250), nullable=False)
    subtitulo: Mapped[str | None] = mapped_column(String(500), nullable=True)
    conteudo: Mapped[str] = mapped_column(Text, nullable=False, default="")

    kind: Mapped[PublicationKind] = mapped_column(
        Enum(PublicationKind, native_enum=False, length=20), nullable=False
    )
    categoria: Mapped[str] = mapped_column(String(60), nullable=False, default="Notícia")
    tipo_social: Mapped[str | None] = mapped_column(String(30), nullable=True)
    topico_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("feed_topics.id"), nullable=True
    )

    autor_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id"), nullable=False
    )
    reconhecido_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id"), nullable=True
    )

    publicado_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[PublicationStatus] = mapped_column(
        Enum(PublicationStatus, native_enum=False, length=30),
        nullable=False,
        default=PublicationStatus.RASCUNHO,
    )
    prioridade: Mapped[PublicationPriority] = mapped_column(
        Enum(PublicationPriority, native_enum=False, length=10),
        nullable=False,
        default=PublicationPriority.NORMAL,
    )

    destaque: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    exige_confirmacao_leitura: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    imagem_capa: Mapped[str | None] = mapped_column(String(500), nullable=True)
    duracao_video: Mapped[str | None] = mapped_column(String(20), nullable=True)
    anexo_nome: Mapped[str | None] = mapped_column(String(255), nullable=True)
    tags: Mapped[list] = mapped_column(JSON, default=list, nullable=False)

    # {scope: all|custom, units: [...], departments: [...], roles: [...], shifts: [...]}
    audiencia: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    curtidas: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    compartilhamentos: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    visualizacoes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    autor = relationship("Usuario", foreign_keys=[autor_id], lazy="joined")
    comentarios = relationship(
        "Comentario", back_populates="publicacao", cascade="all, delete-orphan"
    )
    curtidas_usuarios = relationship(
        "CurtidaPublicacao", back_populates="publicacao", cascade="all, delete-orphan"
    )


class Comentario(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "comentarios"

    publicacao_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("publicacoes.id", ondelete="CASCADE"), nullable=False
    )
    autor_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id"), nullable=False
    )
    texto: Mapped[str] = mapped_column(Text, nullable=False)

    publicacao = relationship("Publicacao", back_populates="comentarios")
    autor = relationship("Usuario", lazy="joined")


class CurtidaPublicacao(Base):
    __tablename__ = "curtidas_publicacao"

    publicacao_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("publicacoes.id", ondelete="CASCADE"), primary_key=True
    )
    usuario_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True
    )
    curtido_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    publicacao = relationship("Publicacao", back_populates="curtidas_usuarios")


class ConfirmacaoLeitura(UUIDPrimaryKey, Base):
    """Confirmação de leitura genérica (publicação, documento, holerite)."""

    __tablename__ = "confirmacoes_leitura"

    entidade: Mapped[ConfirmacaoEntidade] = mapped_column(
        Enum(ConfirmacaoEntidade, native_enum=False, length=30), nullable=False
    )
    entidade_id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), nullable=False)
    usuario_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False
    )
    confirmado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class Aprovacao(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "aprovacoes"

    tipo: Mapped[str] = mapped_column(String(30), nullable=False)  # banner | layout | publicacao
    titulo: Mapped[str] = mapped_column(String(250), nullable=False)
    resumo: Mapped[str | None] = mapped_column(Text, nullable=True)
    solicitante_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id"), nullable=False
    )
    status: Mapped[str] = mapped_column(String(20), default="pendente", nullable=False)
    payload: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    solicitante = relationship("Usuario", lazy="joined")
