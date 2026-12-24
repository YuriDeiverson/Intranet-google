import uuid
from datetime import datetime

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy import Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.base import TimestampMixin, UUIDPrimaryKey


class Notificacao(UUIDPrimaryKey, Base):
    __tablename__ = "notificacoes"

    usuario_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False
    )
    titulo: Mapped[str] = mapped_column(String(200), nullable=False)
    subtitulo: Mapped[str | None] = mapped_column(String(300), nullable=True)
    pagina_alvo: Mapped[str | None] = mapped_column(String(40), nullable=True)
    lida_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class Conversa(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "conversas"

    participante_a_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id"), nullable=False
    )
    participante_b_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id"), nullable=False
    )

    participante_a = relationship("Usuario", foreign_keys=[participante_a_id], lazy="joined")
    participante_b = relationship("Usuario", foreign_keys=[participante_b_id], lazy="joined")
    mensagens = relationship(
        "Mensagem", back_populates="conversa", cascade="all, delete-orphan",
        order_by="Mensagem.criado_em",
    )


class Mensagem(UUIDPrimaryKey, Base):
    __tablename__ = "mensagens"

    conversa_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("conversas.id", ondelete="CASCADE"), nullable=False
    )
    remetente_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id"), nullable=False
    )
    texto: Mapped[str] = mapped_column(Text, nullable=False)
    lida: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    conversa = relationship("Conversa", back_populates="mensagens")
    remetente = relationship("Usuario", lazy="joined")
