import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.deps import AdminUser, CurrentUser, DpOrAdmin, StaffUser, get_db
from app.core.security import hash_password
from app.models.usuario import ROLE_RANK, UserRole, Usuario
from app.schemas.usuario import UsuarioCreate, UsuarioOut, UsuarioOutPublic, UsuarioUpdate
from app.services.serialize import usuario_out, usuario_public

router = APIRouter(prefix="/usuarios", tags=["usuarios"])


def _get_or_404(db: Session, user_id: uuid.UUID) -> Usuario:
    user = db.get(Usuario, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Usuário não encontrado")
    return user


@router.get("", response_model=list[UsuarioOut])
def list_usuarios(
    db: Annotated[Session, Depends(get_db)],
    user: StaffUser,
    busca: str | None = Query(default=None),
    unidade_id: uuid.UUID | None = None,
    apenas_ativos: bool = True,
    limite: int = Query(default=200, le=500),
):
    stmt = select(Usuario).order_by(Usuario.nome)
    if user.role == UserRole.GESTOR:
        stmt = stmt.where(
            or_(Usuario.id == user.id, Usuario.gestor_id == user.id, Usuario.unidade_id == user.unidade_id)
        )
    if apenas_ativos:
        stmt = stmt.where(Usuario.ativo.is_(True))
    if unidade_id:
        stmt = stmt.where(Usuario.unidade_id == unidade_id)
    if busca:
        like = f"%{busca}%"
        stmt = stmt.where(or_(Usuario.nome.ilike(like), Usuario.email.ilike(like)))
    return [usuario_out(u) for u in db.scalars(stmt.limit(limite)).all()]


@router.get("/diretorio", response_model=list[UsuarioOutPublic])
def diretorio(
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
    busca: str | None = Query(default=None),
):
    stmt = select(Usuario).where(Usuario.ativo.is_(True)).order_by(Usuario.nome)
    if busca:
        like = f"%{busca}%"
        stmt = stmt.where(or_(Usuario.nome.ilike(like), Usuario.cargo.ilike(like)))
    return [usuario_public(u) for u in db.scalars(stmt.limit(300)).all()]


@router.get("/{user_id}", response_model=UsuarioOut)
def get_usuario(user_id: uuid.UUID, db: Annotated[Session, Depends(get_db)], _: StaffUser):
    return usuario_out(_get_or_404(db, user_id))


@router.get("/me/perfil", response_model=UsuarioOut)
def meu_perfil(db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    return usuario_out(user)


@router.post("", response_model=UsuarioOut, status_code=status.HTTP_201_CREATED)
def create_usuario(payload: UsuarioCreate, db: Annotated[Session, Depends(get_db)], _: DpOrAdmin):
    exists = db.scalar(select(Usuario).where(Usuario.email == payload.email.lower()))
    if exists:
        raise HTTPException(status.HTTP_409_CONFLICT, "E-mail já cadastrado")
    data = payload.model_dump(exclude={"senha"})
    data["email"] = data["email"].lower()
    novo = Usuario(**data, senha_hash=hash_password(payload.senha))
    db.add(novo)
    db.commit()
    db.refresh(novo)
    return usuario_out(novo)


@router.patch("/{user_id}", response_model=UsuarioOut)
def update_usuario(
    user_id: uuid.UUID,
    payload: UsuarioUpdate,
    db: Annotated[Session, Depends(get_db)],
    actor: StaffUser,
):
    target = _get_or_404(db, user_id)
    # Gestor só pode editar a própria equipe e nunca alterar role
    if actor.role == UserRole.GESTOR and target.id != actor.id:
        if target.gestor_id != actor.id and target.unidade_id != actor.unidade_id:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Fora da sua equipe")
        if payload.role is not None and payload.role != target.role:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Gestor não pode alterar perfil de acesso")
    data = payload.model_dump(exclude_unset=True)
    if "senha" in data:
        senha = data.pop("senha")
        if senha:
            target.senha_hash = hash_password(senha)
    if "email" in data and data["email"]:
        data["email"] = data["email"].lower()
    for k, v in data.items():
        setattr(target, k, v)
    db.commit()
    db.refresh(target)
    return usuario_out(target)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def deactivate_usuario(user_id: uuid.UUID, db: Annotated[Session, Depends(get_db)], _: DpOrAdmin):
    target = _get_or_404(db, user_id)
    target.ativo = False
    db.commit()
