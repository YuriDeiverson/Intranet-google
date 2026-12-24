import enum
import uuid
from datetime import date, datetime

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
)
from sqlalchemy import Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.base import TimestampMixin, UUIDPrimaryKey


class UserRole(str, enum.Enum):
    COLABORADOR = "colaborador"
    GESTOR = "gestor"
    ANALISTA_DP = "analista_dp"
    ADMINISTRADOR = "administrador"


ROLE_RANK = {
    UserRole.COLABORADOR: 0,
    UserRole.GESTOR: 1,
    UserRole.ANALISTA_DP: 2,
    UserRole.ADMINISTRADOR: 3,
}


class Usuario(UUIDPrimaryKey, TimestampMixin, Base):
    __tablename__ = "usuarios"

    nome: Mapped[str] = mapped_column(String(200), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    senha_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, native_enum=False, length=30), nullable=False, default=UserRole.COLABORADOR
    )

    unidade_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("unidades.id"), nullable=True
    )
    gestor_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("usuarios.id"), nullable=True
    )

    cargo: Mapped[str | None] = mapped_column(String(120), nullable=True)
    departamento: Mapped[str | None] = mapped_column(String(120), nullable=True)
    setor: Mapped[str | None] = mapped_column(String(120), nullable=True)
    turno: Mapped[str | None] = mapped_column(String(20), nullable=True)

    telefone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    ramal: Mapped[str | None] = mapped_column(String(20), nullable=True)
    data_admissao: Mapped[date | None] = mapped_column(Date, nullable=True)
    data_nascimento: Mapped[date | None] = mapped_column(Date, nullable=True)
    bio: Mapped[str | None] = mapped_column(String(2000), nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # JSON: [{id, title, date, description, kind, fileName}]
    conquistas: Mapped[list] = mapped_column(JSON, default=list, nullable=False)

    ativo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    fim_periodo_teste: Mapped[date | None] = mapped_column(Date, nullable=True)
    proxima_ferias: Mapped[date | None] = mapped_column(Date, nullable=True)
    ultimo_login_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    unidade = relationship("Unidade", lazy="joined")
    gestor = relationship("Usuario", remote_side="Usuario.id", lazy="joined")
