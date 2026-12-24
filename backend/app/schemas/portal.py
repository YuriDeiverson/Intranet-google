import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class WidgetIn(BaseModel):
    widget_id: str
    titulo: str
    descricao: str | None = None
    coluna: str = "main"
    ativo: bool = True
    ordem: int = 0
    max_itens: int = 5
    audiencia: str = "todos"


class WidgetOut(WidgetIn):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime | None = None


class PortalConfigOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nome_empresa: str
    nome_portal: str
    cor_destaque: str
    exigir_aprovacao_posts: bool
    permitir_posts_sociais: bool
    digest_email: bool
    push_mobile: bool
    unidades: list = []
    departamentos: list = []
    categorias: list = []


class PortalConfigUpdate(BaseModel):
    nome_empresa: str | None = None
    nome_portal: str | None = None
    cor_destaque: str | None = None
    exigir_aprovacao_posts: bool | None = None
    permitir_posts_sociais: bool | None = None
    digest_email: bool | None = None
    push_mobile: bool | None = None
    unidades: list | None = None
    departamentos: list | None = None
    categorias: list | None = None
