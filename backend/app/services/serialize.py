"""Helpers de serialização ORM -> schema, preenchendo campos calculados."""

import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.campanha import Campanha, CampanhaOpcao, CampanhaVoto
from app.models.documento import Documento
from app.models.publicacao import Comentario, ConfirmacaoLeitura, ConfirmacaoEntidade, CurtidaPublicacao, Publicacao
from app.models.usuario import Usuario
from app.schemas.documento import DocumentoOut, DocumentoVersaoOut
from app.schemas.holerite import HoleriteOut
from app.schemas.publicacao import ComentarioOut, PublicacaoOut
from app.schemas.usuario import UsuarioOut, UsuarioOutPublic


def usuario_out(u: Usuario) -> UsuarioOut:
    data = UsuarioOut.model_validate(u)
    data.unidade_nome = u.unidade.nome if u.unidade else None
    data.gestor_nome = u.gestor.nome if u.gestor else None
    return data


def usuario_public(u: Usuario) -> UsuarioOutPublic:
    return UsuarioOutPublic.model_validate(u)


def _confirmados(db: Session, entidade: ConfirmacaoEntidade, ids: list[uuid.UUID], uid: uuid.UUID) -> set[uuid.UUID]:
    if not ids:
        return set()
    rows = db.scalars(
        select(ConfirmacaoLeitura.entidade_id).where(
            ConfirmacaoLeitura.entidade == entidade,
            ConfirmacaoLeitura.entidade_id.in_(ids),
            ConfirmacaoLeitura.usuario_id == uid,
        )
    ).all()
    return set(rows)


def _todos_confirmados(db: Session, entidade: ConfirmacaoEntidade, entidade_id: uuid.UUID) -> list[uuid.UUID]:
    return list(
        db.scalars(
            select(ConfirmacaoLeitura.usuario_id).where(
                ConfirmacaoLeitura.entidade == entidade,
                ConfirmacaoLeitura.entidade_id == entidade_id,
            )
        ).all()
    )


def publicacao_out(db: Session, p: Publicacao, uid: uuid.UUID | None = None) -> PublicacaoOut:
    out = PublicacaoOut.model_validate(p)
    out.autor_nome = p.autor.nome if p.autor else None
    out.confirmados_ids = _todos_confirmados(db, ConfirmacaoEntidade.PUBLICACAO, p.id)
    out.confirmado_por_mim = uid is not None and uid in out.confirmados_ids
    comentarios = sorted(p.comentarios, key=lambda c: c.created_at)
    out.comentarios = [
        ComentarioOut(
            id=c.id,
            autor_id=c.autor_id,
            texto=c.texto,
            created_at=c.created_at,
            autor_nome=c.autor.nome if c.autor else None,
        )
        for c in comentarios
    ]
    if uid is not None:
        out.curtida_por_mim = any(c.usuario_id == uid for c in p.curtidas_usuarios)
    return out


def documento_out(db: Session, d: Documento, uid: uuid.UUID | None = None) -> DocumentoOut:
    out = DocumentoOut.model_validate(d)
    out.confirmado_por_mim = uid is not None and uid in _confirmados(
        db, ConfirmacaoEntidade.DOCUMENTO, [d.id], uid
    )
    out.confirmados_ids = _todos_confirmados(db, ConfirmacaoEntidade.DOCUMENTO, d.id)
    out.versoes = [
        DocumentoVersaoOut(
            id=v.id,
            versao=v.versao,
            resumo=v.resumo,
            criado_em=v.criado_em,
            autor_nome=v.autor.nome if v.autor else None,
        )
        for v in d.versoes
    ]
    return out


def holerite_out(db: Session, h, uid: uuid.UUID | None = None) -> HoleriteOut:
    from app.models.holerite import Holerite
    from app.schemas.holerite import HoleriteOut as HO

    out = HO.model_validate(h)
    out.usuario_nome = h.usuario.nome if h.usuario else None
    out.confirmado_por_mim = uid is not None and uid in _confirmados(
        db, ConfirmacaoEntidade.HOLERITE, [h.id], uid
    )
    return out


def campanha_out(db: Session, c: Campanha, uid: uuid.UUID | None = None):
    from app.schemas.campanha import CampanhaOut, OpcaoOut

    out = CampanhaOut.model_validate(c)
    voto = None
    if uid is not None:
        voto = db.scalar(
            select(CampanhaVoto).where(
                CampanhaVoto.campanha_id == c.id, CampanhaVoto.usuario_id == uid
            )
        )
    contagens = dict(
        db.execute(
            select(CampanhaVoto.opcao_id, func.count())
            .where(CampanhaVoto.campanha_id == c.id)
            .group_by(CampanhaVoto.opcao_id)
        ).all()
    )
    out.opcoes = [
        OpcaoOut(id=o.id, rotulo=o.rotulo, votos=contagens.get(o.id, 0)) for o in c.opcoes
    ]
    out.user_participated = voto is not None
    out.user_vote_opcao_id = voto.opcao_id if voto else None
    out.user_ticket = voto.ticket if voto else None
    return out
