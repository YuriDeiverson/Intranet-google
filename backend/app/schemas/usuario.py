import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.usuario import UserRole


class UnidadeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    nome: str
    estado: str
    cidade: str
    marca: str | None = None
    ativa: bool


class UnidadeCreate(BaseModel):
    nome: str
    estado: str = Field(min_length=2, max_length=2)
    cidade: str
    marca: str | None = None
    ativa: bool = True


class UsuarioBase(BaseModel):
    nome: str
    email: EmailStr
    role: UserRole = UserRole.COLABORADOR
    unidade_id: uuid.UUID | None = None
    gestor_id: uuid.UUID | None = None
    cargo: str | None = None
    departamento: str | None = None
    setor: str | None = None
    turno: str | None = None
    telefone: str | None = None
    ramal: str | None = None
    data_admissao: date | None = None
    data_nascimento: date | None = None
    bio: str | None = None
    avatar_url: str | None = None
    conquistas: list = []
    ativo: bool = True
    fim_periodo_teste: date | None = None
    proxima_ferias: date | None = None


class UsuarioCreate(UsuarioBase):
    senha: str = Field(min_length=6)


class UsuarioUpdate(BaseModel):
    nome: str | None = None
    email: EmailStr | None = None
    role: UserRole | None = None
    unidade_id: uuid.UUID | None = None
    gestor_id: uuid.UUID | None = None
    cargo: str | None = None
    departamento: str | None = None
    setor: str | None = None
    turno: str | None = None
    telefone: str | None = None
    ramal: str | None = None
    data_admissao: date | None = None
    data_nascimento: date | None = None
    bio: str | None = None
    avatar_url: str | None = None
    conquistas: list | None = None
    ativo: bool | None = None
    fim_periodo_teste: date | None = None
    proxima_ferias: date | None = None
    senha: str | None = Field(default=None, min_length=6)


class UsuarioOut(UsuarioBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime
    unidade: UnidadeOut | None = None
    unidade_nome: str | None = None
    gestor_id: uuid.UUID | None = None
    gestor_nome: str | None = None
    ultimo_login_em: datetime | None = None


class UsuarioOutPublic(BaseModel):
    """Versão pública (diretório) — sem dados sensíveis."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    nome: str
    email: str
    cargo: str | None = None
    role: UserRole
    unidade: UnidadeOut | None = None
    departamento: str | None = None
    setor: str | None = None
    turno: str | None = None
    telefone: str | None = None
    ramal: str | None = None
    bio: str | None = None
    avatar_url: str | None = None
    data_admissao: date | None = None
    data_nascimento: date | None = None
    fim_periodo_teste: date | None = None
    conquistas: list = []


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioOutPublic


class LoginRequest(BaseModel):
    email: EmailStr
    senha: str
