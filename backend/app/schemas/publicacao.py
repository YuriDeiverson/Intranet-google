import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.publicacao import (
    PublicationKind,
    PublicationPriority,
    PublicationStatus,
)


class AudienceIn(BaseModel):
    scope: str = "all"  # all | custom
    units: list[str] = []
    departments: list[str] = []
    roles: list[str] = []
    shifts: list[str] = []
    user_ids: list[str] = []  # quando preenchido, restringe a estes usuários


class ComentarioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    autor_id: uuid.UUID
    texto: str
    created_at: datetime
    autor_nome: str | None = None


class PublicacaoBase(BaseModel):
    titulo: str = Field(min_length=1, max_length=250)
    subtitulo: str | None = None
    conteudo: str = ""
    kind: PublicationKind
    categoria: str = "Notícia"
    tipo_social: str | None = None
    topico_id: uuid.UUID | None = None
    status: PublicationStatus = PublicationStatus.RASCUNHO
    publicado_em: datetime | None = None
    prioridade: PublicationPriority = PublicationPriority.NORMAL
    destaque: bool = False
    exige_confirmacao_leitura: bool = False
    imagem_capa: str | None = None
    duracao_video: str | None = None
    anexo_nome: str | None = None
    tags: list[str] = []
    audiencia: AudienceIn = AudienceIn()


class PublicacaoCreate(PublicacaoBase):
    pass


class PublicacaoUpdate(BaseModel):
    titulo: str | None = None
    subtitulo: str | None = None
    conteudo: str | None = None
    categoria: str | None = None
    tipo_social: str | None = None
    topico_id: uuid.UUID | None = None
    status: PublicationStatus | None = None
    publicado_em: datetime | None = None
    prioridade: PublicationPriority | None = None
    destaque: bool | None = None
    exige_confirmacao_leitura: bool | None = None
    imagem_capa: str | None = None
    duracao_video: str | None = None
    anexo_nome: str | None = None
    tags: list[str] | None = None
    audiencia: AudienceIn | None = None


class PublicacaoOut(PublicacaoBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    autor_id: uuid.UUID
    reconhecido_id: uuid.UUID | None = None
    publicado_em: datetime | None = None
    curtidas: int = 0
    compartilhamentos: int = 0
    visualizacoes: int = 0
    created_at: datetime
    autor_nome: str | None = None
    curtida_por_mim: bool = False
    confirmado_por_mim: bool = False
    confirmados_ids: list[uuid.UUID] = []
    comentarios: list[ComentarioOut] = []


class ComentarioCreate(BaseModel):
    texto: str = Field(min_length=1)


class AprovacaoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    tipo: str
    titulo: str
    resumo: str | None = None
    solicitante_id: uuid.UUID
    status: str
    payload: dict = {}
    created_at: datetime
    solicitante_nome: str | None = None
