import uuid
from datetime import datetime

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy import Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.base import TimestampMixin, UUIDPrimaryKey


class Documento(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "documentos"

    titulo: Mapped[str] = mapped_column(String(250), nullable=False)
    categoria: Mapped[str] = mapped_column(String(60), nullable=False)
    descricao: Mapped[str | None] = mapped_column(Text, nullable=True)

    formato: Mapped[str] = mapped_column(String(10), default="PDF", nullable=False)
    tamanho: Mapped[str | None] = mapped_column(String(30), nullable=True)
    arquivo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    obrigatorio: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    exige_confirmacao_leitura: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    versao_atual: Mapped[str] = mapped_column(String(20), default="1.0", nullable=False)
    downloads: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # {scope, units, departments, roles} — mesma estrutura de audiência
    audiencia: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    versoes = relationship(
        "DocumentoVersao", back_populates="documento", cascade="all, delete-orphan",
        order_by="DocumentoVersao.criado_em.desc()",
    )


class DocumentoVersao(UUIDPrimaryKey, Base):
    __tablename__ = "documento_versoes"

    documento_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("documentos.id", ondelete="CASCADE"), nullable=False
    )
    versao: Mapped[str] = mapped_column(String(20), nullable=False)
    resumo: Mapped[str | None] = mapped_column(Text, nullable=True)
    autor_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id"), nullable=True
    )
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    documento = relationship("Documento", back_populates="versoes")
    autor = relationship("Usuario", lazy="joined")
