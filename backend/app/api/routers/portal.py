import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import DpOrAdmin, CurrentUser, get_db
from app.models.portal import PortalConfig, WidgetHomepage
from app.schemas.portal import PortalConfigOut, PortalConfigUpdate, WidgetIn, WidgetOut

router = APIRouter(prefix="/portal", tags=["portal"])


def _get_config(db: Session) -> PortalConfig:
    config = db.get(PortalConfig, 1)
    if config is None:
        config = PortalConfig(id=1)
        db.add(config)
        db.commit()
        db.refresh(config)
    return config


@router.get("/config", response_model=PortalConfigOut)
def get_config(db: Annotated[Session, Depends(get_db)], _: CurrentUser):
    return _get_config(db)


@router.patch("/config", response_model=PortalConfigOut)
def update_config(
    payload: PortalConfigUpdate,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    config = _get_config(db)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(config, k, v)
    db.commit()
    db.refresh(config)
    return config


@router.get("/widgets", response_model=list[WidgetOut])
def list_widgets(db: Annotated[Session, Depends(get_db)], _: CurrentUser):
    return db.scalars(select(WidgetHomepage).order_by(WidgetHomepage.ordem)).all()


@router.put("/widgets", response_model=list[WidgetOut])
def save_widgets(
    payload: list[WidgetIn],
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    db.query(WidgetHomepage).delete()
    for w in payload:
        db.add(WidgetHomepage(**w.model_dump()))
    db.commit()
    return db.scalars(select(WidgetHomepage).order_by(WidgetHomepage.ordem)).all()
