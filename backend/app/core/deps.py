import uuid
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.usuario import ROLE_RANK, UserRole, Usuario

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    db: Annotated[Session, Depends(get_db)],
) -> Usuario:
    if credentials is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token ausente")
    payload = decode_access_token(credentials.credentials)
    if payload is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token inválido ou expirado")
    try:
        user_id = uuid.UUID(payload["sub"])
    except (KeyError, ValueError):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token inválido") from None
    user = db.get(Usuario, user_id)
    if user is None or not user.ativo:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Usuário inativo ou inexistente")
    return user


def require_roles(*roles: UserRole):
    allowed = set(roles)

    def checker(user: Annotated[Usuario, Depends(get_current_user)]) -> Usuario:
        if user.role == UserRole.ADMINISTRADOR or user.role in allowed:
            return user
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Permissão insuficiente")

    return checker


# Atalhos comuns
CurrentUser = Annotated[Usuario, Depends(get_current_user)]
AdminUser = Annotated[Usuario, Depends(require_roles(UserRole.ADMINISTRADOR))]
DpOrAdmin = Annotated[
    Usuario, Depends(require_roles(UserRole.ANALISTA_DP, UserRole.ADMINISTRADOR))
]
StaffUser = Annotated[
    Usuario,
    Depends(require_roles(UserRole.GESTOR, UserRole.ANALISTA_DP, UserRole.ADMINISTRADOR)),
]
