import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.campanha import CampaignKind, CampaignStatus


class CampanhaBase(BaseModel):
    tipo: CampaignKind = CampaignKind.CAMPANHA
    titulo: str
    descricao: str | None = None
    imagem_url: str | None = None
    inicio: date
    fim: date
    status: CampaignStatus = CampaignStatus.AGENDADA
    audiencia_label: str | None = None
    premio: str | None = None
    opcoes: list[str] = []
    contest_hashtag: str | None = None
    ranking_criteria: str = "curtidas"
    require_photo: bool = True
    max_entries_per_user: int = 1


class CampanhaCreate(CampanhaBase):
    pass


class CampanhaUpdate(BaseModel):
    tipo: CampaignKind | None = None
    titulo: str | None = None
    descricao: str | None = None
    imagem_url: str | None = None
    inicio: date | None = None
    fim: date | None = None
    status: CampaignStatus | None = None
    audiencia_label: str | None = None
    premio: str | None = None
    opcoes: list[str] | None = None
    contest_hashtag: str | None = None
    ranking_criteria: str | None = None
    require_photo: bool | None = None
    max_entries_per_user: int | None = None


class OpcaoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    rotulo: str
    votos: int = 0


class CampanhaOut(CampanhaBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    participantes_count: int = 0
    contest_hashtag: str | None = None
    ranking_criteria: str = "curtidas"
    require_photo: bool = True
    max_entries_per_user: int = 1
    created_at: datetime
    opcoes: list[OpcaoOut] = []
    user_participated: bool = False
    user_vote_opcao_id: uuid.UUID | None = None
    user_ticket: str | None = None


class VotoCreate(BaseModel):
    opcao_id: uuid.UUID
