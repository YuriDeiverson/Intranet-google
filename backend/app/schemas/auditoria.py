import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class AuditoriaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    criado_em: datetime
    ator_id: uuid.UUID | None = None
    ator_nome: str
    ator_role: str
    acao: str
    modulo: str
    alvo: str
    resumo: str
    detalhes: str | None = None


class AuditoriaCreate(BaseModel):
    """Uso interno — registro de ação administrativa."""

    ator_id: uuid.UUID | None = None
    ator_nome: str = Field(min_length=1, max_length=200)
    ator_role: str = "colaborador"
    acao: str = Field(min_length=1, max_length=30)
    modulo: str = Field(min_length=1, max_length=40)
    alvo: str = ""
    resumo: str = ""
    detalhes: str | None = None
