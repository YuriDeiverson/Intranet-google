import uuid
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import DpOrAdmin, CurrentUser, get_db
from app.models.banner import Banner
from app.schemas.banner import BannerCreate, BannerOut, BannerUpdate

router = APIRouter(prefix="/banners", tags=["banners"])


@router.get("", response_model=list[BannerOut])
def list_banners(
    db: Annotated[Session, Depends(get_db)],
    _: CurrentUser,
    apenas_ativos: bool = True,
):
    stmt = select(Banner).order_by(Banner.ordem)
    if apenas_ativos:
        hoje = date.today()
        stmt = stmt.where(Banner.ativo.is_(True)).where(
            (Banner.inicio.is_(None)) | (Banner.inicio <= hoje),
            (Banner.fim.is_(None)) | (Banner.fim >= hoje),
        )
    return db.scalars(stmt).all()


@router.post("", response_model=BannerOut, status_code=status.HTTP_201_CREATED)
def create_banner(
    payload: BannerCreate,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    b = Banner(**payload.model_dump())
    db.add(b)
    db.commit()
    db.refresh(b)
    return b


@router.patch("/{banner_id}", response_model=BannerOut)
def update_banner(
    banner_id: uuid.UUID,
    payload: BannerUpdate,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    b = db.get(Banner, banner_id)
    if b is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(b, k, v)
    db.commit()
    db.refresh(b)
    return b


@router.delete("/{banner_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_banner(
    banner_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    b = db.get(Banner, banner_id)
    if b is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    db.delete(b)
    db.commit()
