import enum
import uuid

from sqlalchemy import JSON, Boolean, Date, Enum, ForeignKey, Integer, String, Text
from sqlalchemy import Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.base import TimestampMixin, UUIDPrimaryKey


class CampaignKind(str, enum.Enum):
    ENQUETE = "enquete"
    CAMPANHA = "campanha"
    VOTACAO = "votacao"
    SORTEIO = "sorteio"


class CampaignStatus(str, enum.Enum):
    ATIVA = "ativa"
    ENCERRADA = "encerrada"
    AGENDADA = "agendada"


class Campanha(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "campanhas"

    tipo: Mapped[CampaignKind] = mapped_column(
        Enum(CampaignKind, native_enum=False, length=20), nullable=False, default=CampaignKind.CAMPANHA
    )
    titulo: Mapped[str] = mapped_column(String(250), nullable=False)
    descricao: Mapped[str | None] = mapped_column(Text, nullable=True)
    imagem_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    inicio: Mapped[Date] = mapped_column(Date, nullable=False)
    fim: Mapped[Date] = mapped_column(Date, nullable=False)
    status: Mapped[CampaignStatus] = mapped_column(
        Enum(CampaignStatus, native_enum=False, length=20),
        nullable=False,
        default=CampaignStatus.AGENDADA,
    )
    audiencia_label: Mapped[str | None] = mapped_column(String(200), nullable=True)
    premio: Mapped[str | None] = mapped_column(String(200), nullable=True)
    participantes_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    # concurso no feed social
    contest_hashtag: Mapped[str | None] = mapped_column(String(80), nullable=True)
    ranking_criteria: Mapped[str] = mapped_column(String(30), default="curtidas", nullable=False)
    require_photo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    max_entries_per_user: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    opcoes = relationship(
        "CampanhaOpcao", back_populates="campanha", cascade="all, delete-orphan",
        order_by="CampanhaOpcao.ordem",
    )
    votos = relationship(
        "CampanhaVoto", back_populates="campanha", cascade="all, delete-orphan"
    )


class CampanhaOpcao(UUIDPrimaryKey, Base):
    __tablename__ = "campanha_opcoes"

    campanha_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("campanhas.id", ondelete="CASCADE"), nullable=False
    )
    rotulo: Mapped[str] = mapped_column(String(200), nullable=False)
    ordem: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    campanha = relationship("Campanha", back_populates="opcoes")


class CampanhaVoto(UUIDPrimaryKey, Base):
    __tablename__ = "campanha_votos"

    campanha_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("campanhas.id", ondelete="CASCADE"), nullable=False
    )
    # Nullable: sorteios registram participação sem opção de voto.
    opcao_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("campanha_opcoes.id", ondelete="CASCADE"), nullable=True
    )
    usuario_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False
    )
    ticket: Mapped[str | None] = mapped_column(String(50), nullable=True)

    campanha = relationship("Campanha", back_populates="votos")
    opcao = relationship("CampanhaOpcao", lazy="joined")


class SistemaCorporativo(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "sistemas_corporativos"

    nome: Mapped[str] = mapped_column(String(120), nullable=False)
    descricao: Mapped[str | None] = mapped_column(Text, nullable=True)
    categoria: Mapped[str] = mapped_column(String(40), nullable=False, default="Operações")
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    icone: Mapped[str] = mapped_column(String(40), default="layers", nullable=False)
    sso: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    ativo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    ordem: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    cliques: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class SistemaFavorito(Base):
    __tablename__ = "sistema_favoritos"

    usuario_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True
    )
    sistema_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("sistemas_corporativos.id", ondelete="CASCADE"),
        primary_key=True,
    )
