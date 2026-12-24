import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class FeedTopicBase(BaseModel):
    label: str = Field(min_length=1, max_length=120)
    hashtag: str = Field(min_length=1, max_length=80)
    descricao: str | None = None
    cor: str = "blue"
    ativo: bool = True
    criado_por_dp: bool = False


class FeedTopicCreate(FeedTopicBase):
    pass


class FeedTopicUpdate(BaseModel):
    label: str | None = None
    hashtag: str | None = None
    descricao: str | None = None
    cor: str | None = None
    ativo: bool | None = None


class FeedTopicOut(FeedTopicBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime
