import uuid
from datetime import date, datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.deps import AdminUser, CurrentUser, DpOrAdmin, StaffUser, get_db
from app.models.banner import Banner
from app.models.portal import PortalConfig, WidgetHomepage
from app.models.publicacao import (
    Aprovacao,
    Comentario,
    ConfirmacaoEntidade,
    ConfirmacaoLeitura,
    CurtidaPublicacao,
    PublicationKind,
    PublicationPriority,
    PublicationStatus,
    Publicacao,
)
from app.models.usuario import UserRole, Usuario
from app.schemas.portal import WidgetIn
from app.schemas.publicacao import (
    AprovacaoOut,
    ComentarioCreate,
    ComentarioOut,
    PublicacaoCreate,
    PublicacaoOut,
    PublicacaoUpdate,
)
from app.services.serialize import publicacao_out

router = APIRouter(prefix="/publicacoes", tags=["publicacoes"])


def _get_or_404(db: Session, pub_id: uuid.UUID) -> Publicacao:
    pub = db.get(Publicacao, pub_id)
    if pub is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Publicação não encontrada")
    return pub


def _visivel_para(user: Usuario, pub: Publicacao) -> bool:
    aud = pub.audiencia or {}
    if aud.get("scope") != "custom":
        return True
    unidade_nome = user.unidade.nome if user.unidade else None
    checks = [
        ("units", unidade_nome),
        ("departments", user.departamento),
        ("roles", user.role.value),
        ("shifts", user.turno),
    ]
    for campo, valor in checks:
        lista = aud.get(campo) or []
        if lista and valor not in lista:
            return False
    return True


def _pode_ver(db: Session, user: Usuario, pub: Publicacao) -> bool:
    staff = user.role in (UserRole.GESTOR, UserRole.ANALISTA_DP, UserRole.ADMINISTRADOR)
    if staff:
        return True
    return pub.status == PublicationStatus.PUBLICADO and _visivel_para(user, pub)


@router.get("", response_model=list[PublicacaoOut])
def list_publicacoes(
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
    kind: str | None = Query(default=None, pattern="^(mural|social)$"),
    status_filtro: PublicationStatus | None = Query(default=None, alias="status"),
    categoria: str | None = None,
    busca: str | None = None,
    apenas_publicadas: bool = True,
    limite: int = Query(default=100, le=300),
):
    stmt = select(Publicacao).order_by(Publicacao.publicado_em.desc().nullslast(), Publicacao.created_at.desc())
    staff = user.role in (UserRole.GESTOR, UserRole.ANALISTA_DP, UserRole.ADMINISTRADOR)

    if status_filtro and staff:
        stmt = stmt.where(Publicacao.status == status_filtro)
    elif apenas_publicadas and not staff:
        stmt = stmt.where(Publicacao.status == PublicationStatus.PUBLICADO)
    elif not staff:
        stmt = stmt.where(Publicacao.status == PublicationStatus.PUBLICADO)

    if kind:
        stmt = stmt.where(Publicacao.kind == kind)
    if categoria:
        stmt = stmt.where(Publicacao.categoria == categoria)
    if busca:
        like = f"%{busca}%"
        stmt = stmt.where(or_(Publicacao.titulo.ilike(like), Publicacao.conteudo.ilike(like)))

    pubs = db.scalars(stmt.limit(limite * 3)).all()
    pubs = [p for p in pubs if _pode_ver(db, user, p)][:limite]
    return [publicacao_out(db, p, user.id) for p in pubs]


@router.get("/feed", response_model=list[PublicacaoOut])
def feed_mural(
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
    limite: int = Query(default=20, le=100),
):
    """Feed do mural: publicadas, visíveis ao usuário, ordenadas por destaque/data."""
    stmt = (
        select(Publicacao)
        .where(Publicacao.status == PublicationStatus.PUBLICADO)
        .order_by(Publicacao.destaque.desc(), Publicacao.publicado_em.desc())
        .limit(limite * 3)
    )
    pubs = [p for p in db.scalars(stmt).all() if _visivel_para(user, p)][:limite]
    return [publicacao_out(db, p, user.id) for p in pubs]


@router.post("", response_model=PublicacaoOut, status_code=status.HTTP_201_CREATED)
def create_publicacao(
    payload: PublicacaoCreate,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    is_staff = user.role in (UserRole.GESTOR, UserRole.ANALISTA_DP, UserRole.ADMINISTRADOR)
    is_admin = user.role in (UserRole.ANALISTA_DP, UserRole.ADMINISTRADOR)

    data = payload.model_dump()
    # Colaborador só pode publicar no feed social, sempre já publicado.
    if not is_staff:
        data["kind"] = PublicationKind.SOCIAL
        data["status"] = PublicationStatus.PUBLICADO
        data["publicado_em"] = datetime.now(timezone.utc)
        data["prioridade"] = PublicationPriority.NORMAL
        data["destaque"] = False
        data["exige_confirmacao_leitura"] = False
    else:
        config = db.get(PortalConfig, 1)
        exige_aprovacao = config.exigir_aprovacao_posts if config else True
        status_inicial = payload.status
        if exige_aprovacao and not is_admin and payload.status == PublicationStatus.PUBLICADO:
            status_inicial = PublicationStatus.AGUARDANDO_APROVACAO
        data["status"] = status_inicial
        if status_inicial in (PublicationStatus.PUBLICADO, PublicationStatus.AGENDADO):
            data["publicado_em"] = payload.publicado_em or datetime.now(timezone.utc)

    data["audiencia"] = payload.audiencia.model_dump()
    data["autor_id"] = user.id

    pub = Publicacao(**data)
    db.add(pub)
    db.commit()
    db.refresh(pub)
    return publicacao_out(db, pub, user.id)


@router.get("/{pub_id}", response_model=PublicacaoOut)
def get_publicacao(pub_id: uuid.UUID, db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    pub = _get_or_404(db, pub_id)
    if not _pode_ver(db, user, pub):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Publicação não encontrada")
    pub.visualizacoes += 1
    db.commit()
    return publicacao_out(db, pub, user.id)


@router.patch("/{pub_id}", response_model=PublicacaoOut)
def update_publicacao(
    pub_id: uuid.UUID,
    payload: PublicacaoUpdate,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    pub = _get_or_404(db, pub_id)
    is_staff_alto = user.role in (UserRole.ANALISTA_DP, UserRole.ADMINISTRADOR)
    if pub.autor_id != user.id and user.role not in (UserRole.GESTOR, UserRole.ANALISTA_DP, UserRole.ADMINISTRADOR):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Somente o autor ou staff pode editar")

    data = payload.model_dump(exclude_unset=True)
    if data.get("status") in (PublicationStatus.PUBLICADO, PublicationStatus.AGENDADO) and pub.publicado_em is None:
        data["publicado_em"] = payload.publicado_em or datetime.now(timezone.utc)
    for k, v in data.items():
        setattr(pub, k, v)
    db.commit()
    db.refresh(pub)
    return publicacao_out(db, pub, user.id)


@router.delete("/{pub_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_publicacao(
    pub_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    pub = _get_or_404(db, pub_id)
    is_staff_alto = user.role in (UserRole.ANALISTA_DP, UserRole.ADMINISTRADOR)
    if pub.autor_id != user.id and not is_staff_alto:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Permissão insuficiente")
    db.delete(pub)
    db.commit()


@router.post("/{pub_id}/curtir", response_model=PublicacaoOut)
def toggle_curtida(pub_id: uuid.UUID, db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    pub = _get_or_404(db, pub_id)
    curtida = db.get(CurtidaPublicacao, {"publicacao_id": pub.id, "usuario_id": user.id})
    if curtida:
        db.delete(curtida)
        pub.curtidas = max(0, pub.curtidas - 1)
    else:
        db.add(CurtidaPublicacao(publicacao_id=pub.id, usuario_id=user.id))
        pub.curtidas += 1
    db.commit()
    return publicacao_out(db, pub, user.id)


@router.post("/{pub_id}/confirmar-leitura", response_model=PublicacaoOut)
def confirmar_leitura(pub_id: uuid.UUID, db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    pub = _get_or_404(db, pub_id)
    existe = db.scalar(
        select(ConfirmacaoLeitura).where(
            ConfirmacaoLeitura.entidade == ConfirmacaoEntidade.PUBLICACAO,
            ConfirmacaoLeitura.entidade_id == pub.id,
            ConfirmacaoLeitura.usuario_id == user.id,
        )
    )
    if existe is None:
        db.add(
            ConfirmacaoLeitura(
                entidade=ConfirmacaoEntidade.PUBLICACAO,
                entidade_id=pub.id,
                usuario_id=user.id,
            )
        )
        db.commit()
    return publicacao_out(db, pub, user.id)


@router.post("/{pub_id}/compartilhar", response_model=PublicacaoOut)
def compartilhar(pub_id: uuid.UUID, db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    pub = _get_or_404(db, pub_id)
    pub.compartilhamentos += 1
    db.commit()
    return publicacao_out(db, pub, user.id)


@router.post("/{pub_id}/comentarios", response_model=ComentarioOut, status_code=status.HTTP_201_CREATED)
def add_comentario(
    pub_id: uuid.UUID,
    payload: ComentarioCreate,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    pub = _get_or_404(db, pub_id)
    comentario = Comentario(publicacao_id=pub.id, autor_id=user.id, texto=payload.texto)
    db.add(comentario)
    db.commit()
    db.refresh(comentario)
    return ComentarioOut(
        id=comentario.id,
        autor_id=comentario.autor_id,
        texto=comentario.texto,
        created_at=comentario.created_at,
        autor_nome=user.nome,
    )


# ---------- Aprovações ----------

class AprovacaoCreate(BaseModel):
    tipo: str = Field(pattern="^(banner|layout)$")
    titulo: str = Field(min_length=1, max_length=250)
    resumo: str | None = None
    payload: dict = {}


def _aprovacao_out(a: Aprovacao) -> AprovacaoOut:
    return AprovacaoOut(
        id=a.id, tipo=a.tipo, titulo=a.titulo, resumo=a.resumo,
        solicitante_id=a.solicitante_id, status=a.status, payload=a.payload,
        created_at=a.created_at, solicitante_nome=a.solicitante.nome if a.solicitante else None,
    )


def _parse_date(valor) -> date | None:
    if not valor:
        return None
    if isinstance(valor, date):
        return valor
    try:
        return date.fromisoformat(str(valor)[:10])
    except ValueError:
        return None


def _aplicar_aprovacao(db: Session, ap: Aprovacao) -> bool:
    """Aplica o payload aprovado (banner ou layout de widgets). Retorna True se aplicou."""
    payload = ap.payload or {}
    if ap.tipo == "banner":
        dados = {k: v for k, v in payload.items() if k != "id"}
        banner_id = payload.get("id")
        banner = None
        if banner_id:
            try:
                banner = db.get(Banner, uuid.UUID(str(banner_id)))
            except (ValueError, AttributeError):
                banner = None
        if banner is None:
            banner = Banner(titulo=dados.get("titulo") or ap.titulo, imagem_url=dados.get("imagem_url") or "")
            db.add(banner)
        for k in (
            "titulo", "descricao", "imagem_url", "imagem_tablet_url",
            "imagem_mobile_url", "rotulo_link", "pagina_alvo", "ativo", "ordem",
        ):
            if k in dados:
                setattr(banner, k, dados[k])
        banner.inicio = _parse_date(dados.get("inicio"))
        banner.fim = _parse_date(dados.get("fim"))
        return True
    if ap.tipo == "layout" and isinstance(payload, list):
        widgets = [WidgetIn.model_validate(w) for w in payload]
        db.query(WidgetHomepage).delete()
        for w in widgets:
            db.add(WidgetHomepage(**w.model_dump()))
        return True
    return False


@router.post("/aprovacoes", response_model=AprovacaoOut, status_code=status.HTTP_201_CREATED)
def criar_aprovacao(
    payload: AprovacaoCreate,
    db: Annotated[Session, Depends(get_db)],
    user: StaffUser,
):
    ap = Aprovacao(
        tipo=payload.tipo,
        titulo=payload.titulo,
        resumo=payload.resumo,
        solicitante_id=user.id,
        payload=payload.payload,
    )
    db.add(ap)
    db.commit()
    db.refresh(ap)
    return _aprovacao_out(ap)


@router.get("/aprovacoes/lista", response_model=list[AprovacaoOut])
def list_aprovacoes(db: Annotated[Session, Depends(get_db)], _: DpOrAdmin):
    rows = db.scalars(select(Aprovacao).order_by(Aprovacao.created_at.desc())).all()
    return [_aprovacao_out(a) for a in rows]


@router.post("/aprovacoes/{aprovacao_id}/decidir")
def decidir_aprovacao(
    aprovacao_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
    decisao: str = Query(pattern="^(aprovar|rejeitar)$"),
):
    ap = db.get(Aprovacao, aprovacao_id)
    if ap is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    if ap.status != "pendente":
        raise HTTPException(status.HTTP_409_CONFLICT, "Solicitação já foi decidida")
    ap.status = "aprovado" if decisao == "aprovar" else "rejeitado"
    aplicado = False
    if decisao == "aprovar":
        aplicado = _aplicar_aprovacao(db, ap)
    db.commit()
    return {"status": ap.status, "aplicado": aplicado}
