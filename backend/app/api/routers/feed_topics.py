import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser, DpOrAdmin, StaffUser, get_db
from app.models.feed_topic import FeedTopic
from app.schemas.feed_topic import FeedTopicCreate, FeedTopicOut, FeedTopicUpdate

router = APIRouter(prefix="/feed-topics", tags=["feed-topics"])


def _norm_hashtag(tag: str) -> str:
    tag = tag.strip().replace(" ", "")
    return tag if tag.startswith("#") else f"#{tag}"


@router.get("", response_model=list[FeedTopicOut])
def list_topics(
    db: Annotated[Session, Depends(get_db)],
    _: CurrentUser,
    apenas_ativos: bool = False,
):
    stmt = select(FeedTopic).order_by(FeedTopic.created_at)
    if apenas_ativos:
        stmt = stmt.where(FeedTopic.ativo.is_(True))
    return db.scalars(stmt).all()


@router.post("", response_model=FeedTopicOut, status_code=status.HTTP_201_CREATED)
def create_topic(
    payload: FeedTopicCreate,
    db: Annotated[Session, Depends(get_db)],
    user: DpOrAdmin,
):
    payload.hashtag = _norm_hashtag(payload.hashtag)
    existe = db.scalar(select(FeedTopic).where(FeedTopic.hashtag == payload.hashtag))
    if existe:
        raise HTTPException(status.HTTP_409_CONFLICT, "Hashtag já cadastrada")
    t = FeedTopic(**payload.model_dump())
    t.criado_por_dp = True
    db.add(t)
    db.commit()
    db.refresh(t)
    return t


@router.patch("/{topic_id}", response_model=FeedTopicOut)
def update_topic(
    topic_id: uuid.UUID,
    payload: FeedTopicUpdate,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    t = db.get(FeedTopic, topic_id)
    if t is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tópico não encontrado")
    dados = payload.model_dump(exclude_unset=True)
    if "hashtag" in dados and dados["hashtag"]:
        dados["hashtag"] = _norm_hashtag(dados["hashtag"])
        conflito = db.scalar(
            select(FeedTopic).where(
                FeedTopic.hashtag == dados["hashtag"], FeedTopic.id != t.id
            )
        )
        if conflito:
            raise HTTPException(status.HTTP_409_CONFLICT, "Hashtag já cadastrada")
    for k, v in dados.items():
        setattr(t, k, v)
    db.commit()
    db.refresh(t)
    return t


@router.delete("/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_topic(
    topic_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    t = db.get(FeedTopic, topic_id)
    if t is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tópico não encontrado")
    # desvincula publicações que usavam o tópico
    from app.models.publicacao import Publicacao

    for p in db.scalars(select(Publicacao).where(Publicacao.topico_id == t.id)).all():
        p.topico_id = None
    db.delete(t)
    db.commit()
