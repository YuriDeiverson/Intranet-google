import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.feriado import HolidayScope, OperationMode


class FeriadoBase(BaseModel):
    titulo: str
    data: date
    escopo: HolidayScope = HolidayScope.NACIONAL
    estados: list[str] = []
    cidades: list[str] = []
    unidades_ids: list[uuid.UUID] = []
    modo_operacao: OperationMode = OperationMode.FECHADO
    horario_especial: str | None = None
    observacao_dp: str | None = None
    publicado_dp: bool = False
    situacao: str = "confirmado"  # confirmado | provisorio


class FeriadoCreate(FeriadoBase):
    pass


class FeriadoUpdate(BaseModel):
    titulo: str | None = None
    data: date | None = None
    escopo: HolidayScope | None = None
    estados: list[str] | None = None
    cidades: list[str] | None = None
    unidades_ids: list[uuid.UUID] | None = None
    modo_operacao: OperationMode | None = None
    horario_especial: str | None = None
    observacao_dp: str | None = None
    publicado_dp: bool | None = None
    situacao: str | None = None


class FeriadoOut(FeriadoBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime | None = None


class FeriadoAuditoriaOut(BaseModel):
    id: uuid.UUID
    feriado_id: uuid.UUID | None = None
    acao: str
    detalhes: dict = {}
    created_at: datetime | None = None
    usuario_nome: str | None = None
    feriado_titulo: str | None = None


class FeriadoImportPayload(BaseModel):
    csv: str = Field(min_length=1)
