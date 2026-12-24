import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.publicacao import AudienceIn


class DocumentoBase(BaseModel):
    titulo: str
    categoria: str
    descricao: str | None = None
    formato: str = "PDF"
    tamanho: str | None = None
    arquivo_url: str | None = None
    obrigatorio: bool = False
    exige_confirmacao_leitura: bool = False
    audiencia: AudienceIn = AudienceIn()


class DocumentoCreate(DocumentoBase):
    versao: str = "1.0"
    resumo_versao: str | None = None


class DocumentoUpdate(BaseModel):
    titulo: str | None = None
    categoria: str | None = None
    descricao: str | None = None
    formato: str | None = None
    tamanho: str | None = None
    arquivo_url: str | None = None
    obrigatorio: bool | None = None
    exige_confirmacao_leitura: bool | None = None
    audiencia: AudienceIn | None = None


class DocumentoVersaoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    versao: str
    resumo: str | None = None
    criado_em: datetime
    autor_nome: str | None = None


class DocumentoOut(DocumentoBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    versao_atual: str
    downloads: int = 0
    created_at: datetime
    updated_at: datetime
    confirmado_por_mim: bool = False
    confirmados_ids: list[uuid.UUID] = []
    versoes: list[DocumentoVersaoOut] = []
