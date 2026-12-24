import enum
import uuid
from datetime import date

from sqlalchemy import JSON, Boolean, Date, Enum, ForeignKey, String, Text
from sqlalchemy import Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.base import TimestampMixin, UUIDPrimaryKey


class HolidayScope(str, enum.Enum):
    NACIONAL = "nacional"
    ESTADUAL = "estadual"
    MUNICIPAL = "municipal"
    FACULTATIVO = "facultativo"


class OperationMode(str, enum.Enum):
    FECHADO = "fechado"
    HORARIO_ESPECIAL = "horario_especial"
    NORMAL = "normal"


class FeriadoOperacao(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "feriados_operacao"

    titulo: Mapped[str] = mapped_column(String(200), nullable=False)
    data: Mapped[date] = mapped_column(Date, nullable=False)
    escopo: Mapped[HolidayScope] = mapped_column(
        Enum(HolidayScope, native_enum=False, length=20), nullable=False, default=HolidayScope.NACIONAL
    )

    # [] = todos os estados / todas as cidades
    estados: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    cidades: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    unidades_ids: Mapped[list] = mapped_column(JSON, default=list, nullable=False)

    modo_operacao: Mapped[OperationMode] = mapped_column(
        Enum(OperationMode, native_enum=False, length=20),
        nullable=False,
        default=OperationMode.FECHADO,
    )
    horario_especial: Mapped[str | None] = mapped_column(String(100), nullable=True)
    observacao_dp: Mapped[str | None] = mapped_column(Text, nullable=True)
    publicado_dp: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # confirmado = cadastro validado pelo DP; provisorio = importado/sugerido pendente de validação
    situacao: Mapped[str] = mapped_column(String(20), default="confirmado", nullable=False)


class FeriadoAuditoria(UUIDPrimaryKey, TimestampMixin, Base):
    """Trilha de auditoria das alterações de feriados feitas pelo DP."""

    __tablename__ = "feriados_auditoria"

    feriado_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("feriados_operacao.id", ondelete="SET NULL"), nullable=True
    )
    acao: Mapped[str] = mapped_column(String(20), nullable=False)  # criar | editar | excluir | importar
    usuario_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id", ondelete="SET NULL"), nullable=True
    )
    detalhes: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    feriado = relationship("FeriadoOperacao", lazy="joined")
    usuario = relationship("Usuario", lazy="joined")
