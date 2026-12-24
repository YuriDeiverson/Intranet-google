import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict


class BannerBase(BaseModel):
    titulo: str
    descricao: str | None = None
    imagem_url: str
    imagem_tablet_url: str | None = None
    imagem_mobile_url: str | None = None
    rotulo_link: str | None = None
    pagina_alvo: str = "inicio"
    inicio: date | None = None
    fim: date | None = None
    ativo: bool = True
    ordem: int = 0


class BannerCreate(BannerBase):
    pass


class BannerUpdate(BaseModel):
    titulo: str | None = None
    descricao: str | None = None
    imagem_url: str | None = None
    imagem_tablet_url: str | None = None
    imagem_mobile_url: str | None = None
    rotulo_link: str | None = None
    pagina_alvo: str | None = None
    inicio: date | None = None
    fim: date | None = None
    ativo: bool | None = None
    ordem: int | None = None


class BannerOut(BannerBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime
