import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.deps import DpOrAdmin, CurrentUser, StaffUser, get_db
from app.models.campanha import Campanha, CampanhaOpcao, CampanhaVoto
from app.schemas.campanha import CampanhaCreate, CampanhaOut, CampanhaUpdate, VotoCreate
from app.services.serialize import campanha_out

router = APIRouter(prefix="/campanhas", tags=["campanhas"])


@router.get("", response_model=list[CampanhaOut])
def list_campanhas(db: Annotated[Session, Depends(get_db)], user: CurrentUser):
    rows = db.scalars(select(Campanha).order_by(Campanha.fim.desc())).all()
    return [campanha_out(db, c, user.id) for c in rows]


@router.post("", response_model=CampanhaOut, status_code=status.HTTP_201_CREATED)
def create_campanha(
    payload: CampanhaCreate,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    data = payload.model_dump(exclude={"opcoes"})
    c = Campanha(**data)
    db.add(c)
    db.flush()
    for i, rotulo in enumerate(payload.opcoes):
        db.add(CampanhaOpcao(campanha_id=c.id, rotulo=rotulo, ordem=i))
    db.commit()
    db.refresh(c)
    return campanha_out(db, c)


@router.patch("/{campanha_id}", response_model=CampanhaOut)
def update_campanha(
    campanha_id: uuid.UUID,
    payload: CampanhaUpdate,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    c = db.get(Campanha, campanha_id)
    if c is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Campanha não encontrada")
    dados = payload.model_dump(exclude_unset=True)
    opcoes = dados.pop("opcoes", None)
    for k, v in dados.items():
        setattr(c, k, v)
    if opcoes is not None:
        # Sincroniza rótulos por posição preservando votos das opções mantidas.
        existentes = list(c.opcoes)
        for i, rotulo in enumerate(opcoes):
            if i < len(existentes):
                existentes[i].rotulo = rotulo
                existentes[i].ordem = i
            else:
                db.add(CampanhaOpcao(campanha_id=c.id, rotulo=rotulo, ordem=i))
        for extra in existentes[len(opcoes):]:
            db.delete(extra)
    db.commit()
    db.refresh(c)
    return campanha_out(db, c)


@router.delete("/{campanha_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_campanha(
    campanha_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
):
    c = db.get(Campanha, campanha_id)
    if c is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    db.delete(c)
    db.commit()


@router.post("/{campanha_id}/votar", response_model=CampanhaOut)
def votar(
    campanha_id: uuid.UUID,
    payload: VotoCreate,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    c = db.get(Campanha, campanha_id)
    if c is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Campanha não encontrada")
    opcao = db.get(CampanhaOpcao, payload.opcao_id)
    if opcao is None or opcao.campanha_id != c.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Opção inválida")

    voto = db.scalar(
        select(CampanhaVoto).where(
            CampanhaVoto.campanha_id == c.id, CampanhaVoto.usuario_id == user.id
        )
    )
    if voto is None:
        import secrets

        voto = CampanhaVoto(
            campanha_id=c.id,
            opcao_id=opcao.id,
            usuario_id=user.id,
            ticket=f"TCK-{secrets.token_hex(3).upper()}",
        )
        db.add(voto)
        c.participantes_count = (c.participantes_count or 0) + 1
    else:
        voto.opcao_id = opcao.id  # troca o voto
    db.commit()
    db.refresh(c)
    return campanha_out(db, c, user.id)


@router.post("/{campanha_id}/participar", response_model=CampanhaOut)
def participar(
    campanha_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
):
    """Registra participação em sorteios/campanhas sem opções de voto."""
    c = db.get(Campanha, campanha_id)
    if c is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Campanha não encontrada")
    voto = db.scalar(
        select(CampanhaVoto).where(
            CampanhaVoto.campanha_id == c.id, CampanhaVoto.usuario_id == user.id
        )
    )
    if voto is None:
        import secrets

        voto = CampanhaVoto(
            campanha_id=c.id,
            opcao_id=None,
            usuario_id=user.id,
            ticket=f"TCK-{secrets.token_hex(3).upper()}",
        )
        db.add(voto)
        c.participantes_count = (c.participantes_count or 0) + 1
    db.commit()
    db.refresh(c)
    return campanha_out(db, c, user.id)
