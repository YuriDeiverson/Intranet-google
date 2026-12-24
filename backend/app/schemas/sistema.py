import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class SistemaBase(BaseModel):
    nome: str
    descricao: str | None = None
    categoria: str = "Operações"
    url: str
    icone: str = "layers"
    sso: bool = True
    ativo: bool = True
    ordem: int = 0


class SistemaCreate(SistemaBase):
    pass


class SistemaUpdate(BaseModel):
    nome: str | None = None
    descricao: str | None = None
    categoria: str | None = None
    url: str | None = None
    icone: str | None = None
    sso: bool | None = None
    ativo: bool | None = None
    ordem: int | None = None


class SistemaOut(SistemaBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    cliques: int = 0
    favorito: bool = False


class NotificacaoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    titulo: str
    subtitulo: str | None = None
    pagina_alvo: str | None = None
    lida: bool = False
    criado_em: datetime | None = None
