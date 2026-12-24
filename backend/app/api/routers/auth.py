from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser, get_db
from app.core.security import create_access_token, verify_password
from app.models.usuario import Usuario
from app.schemas.usuario import LoginRequest, TokenOut, UsuarioOutPublic
from app.services.serialize import usuario_public

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenOut)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(Usuario).where(Usuario.email == payload.email.lower()))
    if user is None or not verify_password(payload.senha, user.senha_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "E-mail ou senha inválidos")
    if not user.ativo:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Usuário inativo")
    from datetime import datetime, timezone

    user.ultimo_login_em = datetime.now(timezone.utc)
    db.commit()
    token = create_access_token(str(user.id), extra={"role": user.role.value})
    return TokenOut(access_token=token, usuario=usuario_public(user))


@router.get("/me", response_model=UsuarioOutPublic)
def me(user: CurrentUser):
    return usuario_public(user)
