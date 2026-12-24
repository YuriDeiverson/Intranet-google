from typing import Annotated, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser, get_db
from app.models.analytics import EventoAnalytics

router = APIRouter(prefix="/analytics", tags=["analytics"])

EventoTipo = Literal["page_view", "system_click", "engajamento"]


class EventoIn(BaseModel):
    tipo: EventoTipo
    pagina: str | None = Field(default=None, max_length=60)
    dispositivo: str | None = Field(default=None, max_length=20)
    duracao_seg: int | None = Field(default=None, ge=0, le=86400)


class EventoBatch(BaseModel):
    eventos: list[EventoIn] = Field(min_length=1, max_length=50)


@router.post("/eventos", status_code=204)
def registrar_eventos(
    payload: EventoBatch,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    for ev in payload.eventos:
        db.add(
            EventoAnalytics(
                usuario_id=user.id,
                tipo=ev.tipo,
                pagina=ev.pagina,
                dispositivo=ev.dispositivo,
                duracao_seg=ev.duracao_seg,
            )
        )
    db.commit()
