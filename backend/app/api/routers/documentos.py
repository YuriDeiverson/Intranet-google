import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import AdminUser, CurrentUser, DpOrAdmin, StaffUser, get_db
from app.models.documento import Documento, DocumentoVersao
from app.models.publicacao import ConfirmacaoEntidade, ConfirmacaoLeitura
from app.models.usuario import UserRole, Usuario
from app.schemas.documento import DocumentoCreate, DocumentoOut, DocumentoUpdate
from app.services.serialize import documento_out

router = APIRouter(prefix="/documentos", tags=["documentos"])

STAFF_ROLES = (UserRole.GESTOR, UserRole.ANALISTA_DP, UserRole.ADMINISTRADOR)


def _get_or_404(db: Session, doc_id: uuid.UUID) -> Documento:
    doc = db.get(Documento, doc_id)
    if doc is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Documento não encontrado")
    return doc


def _visivel_para(user: Usuario, doc: Documento) -> bool:
    """Mesma lógica de audiência das publicações + restrição por usuário."""
    aud = doc.audiencia or {}
    if aud.get("scope") != "custom":
        return True
    user_ids = [str(x) for x in (aud.get("user_ids") or [])]
    if user_ids:
        return str(user.id) in user_ids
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


def _garantir_visivel(user: Usuario, doc: Documento) -> None:
    if user.role in STAFF_ROLES:
        return
    if not _visivel_para(user, doc):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Documento não encontrado")


@router.get("", response_model=list[DocumentoOut])
def list_documentos(
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
    categoria: str | None = None,
    busca: str | None = None,
):
    stmt = select(Documento).order_by(Documento.updated_at.desc())
    if categoria:
        stmt = stmt.where(Documento.categoria == categoria)
    if busca:
        stmt = stmt.where(Documento.titulo.ilike(f"%{busca}%"))
    docs = db.scalars(stmt).all()
    if user.role not in STAFF_ROLES:
        docs = [d for d in docs if _visivel_para(user, d)]
    return [documento_out(db, d, user.id) for d in docs]


@router.get("/{doc_id}", response_model=DocumentoOut)
def get_documento(doc_id: uuid.UUID, db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    doc = _get_or_404(db, doc_id)
    _garantir_visivel(user, doc)
    return documento_out(db, doc, user.id)


@router.post("", response_model=DocumentoOut, status_code=status.HTTP_201_CREATED)
def create_documento(
    payload: DocumentoCreate,
    db: Annotated[Session, Depends(get_db)],
    user: DpOrAdmin,
):
    data = payload.model_dump(exclude={"versao", "resumo_versao"})
    data["audiencia"] = payload.audiencia.model_dump()
    doc = Documento(**data, versao_atual=payload.versao)
    db.add(doc)
    db.flush()
    db.add(
        DocumentoVersao(
            documento_id=doc.id, versao=payload.versao,
            resumo=payload.resumo_versao, autor_id=user.id,
        )
    )
    db.commit()
    db.refresh(doc)
    return documento_out(db, doc, user.id)


@router.patch("/{doc_id}", response_model=DocumentoOut)
def update_documento(
    doc_id: uuid.UUID,
    payload: DocumentoUpdate,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    doc = _get_or_404(db, doc_id)
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(doc, k, v)
    db.commit()
    db.refresh(doc)
    return documento_out(db, doc)


@router.post("/{doc_id}/versoes", response_model=DocumentoOut, status_code=status.HTTP_201_CREATED)
def nova_versao(
    doc_id: uuid.UUID,
    user: DpOrAdmin,
    versao: str = Query(..., min_length=1),
    resumo: str | None = None,
    db: Session = Depends(get_db),
):
    doc = _get_or_404(db, doc_id)
    doc.versao_atual = versao
    db.add(DocumentoVersao(documento_id=doc.id, versao=versao, resumo=resumo, autor_id=user.id))
    db.commit()
    db.refresh(doc)
    return documento_out(db, doc, user.id)


@router.post("/{doc_id}/confirmar-leitura", response_model=DocumentoOut)
def confirmar_leitura(doc_id: uuid.UUID, db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    doc = _get_or_404(db, doc_id)
    _garantir_visivel(user, doc)
    existe = db.scalar(
        select(ConfirmacaoLeitura).where(
            ConfirmacaoLeitura.entidade == ConfirmacaoEntidade.DOCUMENTO,
            ConfirmacaoLeitura.entidade_id == doc.id,
            ConfirmacaoLeitura.usuario_id == user.id,
        )
    )
    if existe is None:
        db.add(
            ConfirmacaoLeitura(
                entidade=ConfirmacaoEntidade.DOCUMENTO,
                entidade_id=doc.id,
                usuario_id=user.id,
            )
        )
        db.commit()
    return documento_out(db, doc, user.id)


@router.post("/{doc_id}/download", response_model=DocumentoOut)
def registrar_download(doc_id: uuid.UUID, db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    doc = _get_or_404(db, doc_id)
    _garantir_visivel(user, doc)
    doc.downloads += 1
    db.commit()
    return documento_out(db, doc, user.id)


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_documento(
    doc_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    doc = _get_or_404(db, doc_id)
    db.execute(
        ConfirmacaoLeitura.__table__.delete().where(
            ConfirmacaoLeitura.entidade == ConfirmacaoEntidade.DOCUMENTO,
            ConfirmacaoLeitura.entidade_id == doc.id,
        )
    )
    db.delete(doc)
    db.commit()
