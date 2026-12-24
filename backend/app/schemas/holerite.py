import uuid
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class HoleriteCreate(BaseModel):
    usuario_id: uuid.UUID
    competencia: str  # YYYY-MM
    valor_liquido: Decimal | None = None
    arquivo_url: str | None = None


class HoleriteUpdate(BaseModel):
    competencia: str | None = None  # YYYY-MM
    valor_liquido: Decimal | None = None
    arquivo_url: str | None = None
    emitido_em: datetime | None = None


class HoleriteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    usuario_id: uuid.UUID
    competencia: str
    valor_liquido: Decimal | None = None
    arquivo_url: str | None = None
    emitido_em: datetime | None = None
    created_at: datetime
    usuario_nome: str | None = None
    confirmado_por_mim: bool = False
