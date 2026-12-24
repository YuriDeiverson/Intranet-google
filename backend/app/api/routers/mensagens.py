import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser, get_db
from app.models.mensagem import Conversa, Mensagem, Notificacao
from app.models.usuario import Usuario
from app.schemas.sistema import NotificacaoOut

router = APIRouter(tags=["comunicacao"])


# ---------- Notificações ----------

@router.get("/notificacoes", response_model=list[NotificacaoOut])
def list_notificacoes(db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    rows = db.scalars(
        select(Notificacao)
        .where(Notificacao.usuario_id == user.id)
        .order_by(Notificacao.criado_em.desc())
        .limit(50)
    ).all()
    out = []
    for n in rows:
        o = NotificacaoOut.model_validate(n)
        o.lida = n.lida_em is not None
        out.append(o)
    return out


@router.post("/notificacoes/{notif_id}/ler", status_code=status.HTTP_204_NO_CONTENT)
def ler_notificacao(
    notif_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    from datetime import datetime, timezone

    n = db.get(Notificacao, notif_id)
    if n is None or n.usuario_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    n.lida_em = datetime.now(timezone.utc)
    db.commit()


@router.post("/notificacoes/ler-todas", status_code=status.HTTP_204_NO_CONTENT)
def ler_todas(db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    from datetime import datetime, timezone

    db.execute(
        Notificacao.__table__.update()
        .where(Notificacao.usuario_id == user.id, Notificacao.lida_em.is_(None))
        .values(lida_em=datetime.now(timezone.utc))
    )
    db.commit()


# ---------- Mensagens ----------

class MensagemCreate(BaseModel):
    destinatario_id: uuid.UUID
    texto: str = Field(min_length=1)


class MensagemOut(BaseModel):
    id: uuid.UUID
    conversa_id: uuid.UUID
    remetente_id: uuid.UUID
    texto: str
    lida: bool
    criado_em: str
    remetente_nome: str | None = None


class ConversaOut(BaseModel):
    id: uuid.UUID
    participante_id: uuid.UUID
    participante_nome: str | None = None
    ultima_mensagem: str | None = None
    ultima_mensagem_em: str | None = None
    ultimo_remetente_id: uuid.UUID | None = None
    nao_lidas: int = 0


def _conversa_out(db: Session, c: Conversa, user: Usuario) -> ConversaOut:
    outro = c.participante_b if c.participante_a_id == user.id else c.participante_a
    ultima = c.mensagens[-1] if c.mensagens else None
    return ConversaOut(
        id=c.id,
        participante_id=outro.id if outro else c.participante_b_id,
        participante_nome=outro.nome if outro else None,
        ultima_mensagem=ultima.texto if ultima else None,
        ultima_mensagem_em=ultima.criado_em.isoformat() if ultima and ultima.criado_em else None,
        ultimo_remetente_id=ultima.remetente_id if ultima else None,
        nao_lidas=sum(1 for m in c.mensagens if m.remetente_id != user.id and not m.lida),
    )


@router.get("/mensagens/conversas", response_model=list[ConversaOut])
def list_conversas(db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    conversas = db.scalars(
        select(Conversa).where(
            or_(Conversa.participante_a_id == user.id, Conversa.participante_b_id == user.id)
        )
    ).all()
    return [_conversa_out(db, c, user) for c in conversas]


class ConversaCreate(BaseModel):
    destinatario_id: uuid.UUID


@router.post("/mensagens/conversas", response_model=ConversaOut, status_code=status.HTTP_201_CREATED)
def abrir_conversa(
    payload: ConversaCreate,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    """Find-or-create da conversa com um destinatário (sem enviar mensagem)."""
    if payload.destinatario_id == user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Não é possível conversar consigo mesmo")
    if db.get(Usuario, payload.destinatario_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Destinatário não encontrado")

    a, b = sorted([user.id, payload.destinatario_id])
    conversa = db.scalar(
        select(Conversa).where(
            Conversa.participante_a_id == a, Conversa.participante_b_id == b
        )
    )
    if conversa is None:
        conversa = Conversa(participante_a_id=a, participante_b_id=b)
        db.add(conversa)
        db.commit()
        db.refresh(conversa)
    return _conversa_out(db, conversa, user)


@router.post("/mensagens", response_model=ConversaOut, status_code=status.HTTP_201_CREATED)
def enviar_mensagem(
    payload: MensagemCreate,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    if payload.destinatario_id == user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Não é possível enviar mensagem para si mesmo")
    if db.get(Usuario, payload.destinatario_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Destinatário não encontrado")

    a, b = sorted([user.id, payload.destinatario_id])
    conversa = db.scalar(
        select(Conversa).where(
            Conversa.participante_a_id == a, Conversa.participante_b_id == b
        )
    )
    if conversa is None:
        conversa = Conversa(participante_a_id=a, participante_b_id=b)
        db.add(conversa)
        db.flush()

    db.add(
        Mensagem(
            conversa_id=conversa.id,
            remetente_id=user.id,
            texto=payload.texto,
        )
    )
    db.commit()
    db.refresh(conversa)
    return _conversa_out(db, conversa, user)


@router.get("/mensagens/{conversa_id}", response_model=list[MensagemOut])
def list_mensagens(
    conversa_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    conversa = db.get(Conversa, conversa_id)
    if conversa is None or user.id not in (conversa.participante_a_id, conversa.participante_b_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    # marca como lidas as recebidas
    for m in conversa.mensagens:
        if m.remetente_id != user.id:
            m.lida = True
    db.commit()
    return [
        MensagemOut(
            id=m.id,
            conversa_id=m.conversa_id,
            remetente_id=m.remetente_id,
            texto=m.texto,
            lida=m.lida,
            criado_em=m.criado_em.isoformat() if m.criado_em else "",
            remetente_nome=m.remetente.nome if m.remetente else None,
        )
        for m in conversa.mensagens
    ]
