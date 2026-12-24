import csv
import io
import uuid
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser, DpOrAdmin, get_db
from app.models.feriado import FeriadoAuditoria, FeriadoOperacao, HolidayScope, OperationMode
from app.schemas.feriado import (
    FeriadoAuditoriaOut,
    FeriadoCreate,
    FeriadoImportPayload,
    FeriadoOut,
    FeriadoUpdate,
)

router = APIRouter(prefix="/feriados", tags=["feriados"])

SITUACOES = {"confirmado", "provisorio"}


def _get_or_404(db: Session, fid: uuid.UUID) -> FeriadoOperacao:
    f = db.get(FeriadoOperacao, fid)
    if f is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Feriado não encontrado")
    return f


def _auditar(
    db: Session,
    acao: str,
    user,
    feriado: FeriadoOperacao | None = None,
    detalhes: dict | None = None,
) -> None:
    db.add(
        FeriadoAuditoria(
            feriado_id=feriado.id if feriado else None,
            acao=acao,
            usuario_id=user.id,
            detalhes=detalhes or {},
        )
    )


@router.get("", response_model=list[FeriadoOut])
def list_feriados(
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
    de: date | None = None,
    ate: date | None = None,
    ano: int | None = None,
    estado: str | None = None,
    municipio: str | None = None,
    escopo: HolidayScope | None = None,
    apenas_publicados: bool = False,
):
    stmt = select(FeriadoOperacao).order_by(FeriadoOperacao.data)
    if apenas_publicados or user.role.value == "colaborador":
        stmt = stmt.where(FeriadoOperacao.publicado_dp.is_(True))
    if user.role.value == "colaborador":
        # Pontos facultativos são gestão exclusiva do DP — não aparecem no calendário do colaborador.
        stmt = stmt.where(FeriadoOperacao.escopo != HolidayScope.FACULTATIVO)
    if de:
        stmt = stmt.where(FeriadoOperacao.data >= de)
    if ate:
        stmt = stmt.where(FeriadoOperacao.data <= ate)
    if ano:
        stmt = stmt.where(FeriadoOperacao.data >= date(ano, 1, 1), FeriadoOperacao.data <= date(ano, 12, 31))
    if escopo:
        stmt = stmt.where(FeriadoOperacao.escopo == escopo)
    rows = list(db.scalars(stmt).all())
    # Filtros sobre listas JSON (estados/cidades) são aplicados em memória — volume pequeno.
    if estado:
        uf = estado.upper()
        rows = [f for f in rows if uf in (f.estados or [])]
    if municipio:
        rows = [f for f in rows if municipio in (f.cidades or [])]
    return rows


@router.get("/proximos", response_model=list[FeriadoOut])
def proximos_feriados(
    db: Annotated[Session, Depends(get_db)],
    user: CurrentUser,
    limite: int = Query(default=10, le=50),
):
    hoje = date.today()
    rows = db.scalars(
        select(FeriadoOperacao)
        .where(FeriadoOperacao.data >= hoje, FeriadoOperacao.publicado_dp.is_(True))
        .order_by(FeriadoOperacao.data)
        .limit(limite)
    ).all()
    return rows


@router.post("", response_model=FeriadoOut, status_code=status.HTTP_201_CREATED)
def create_feriado(
    payload: FeriadoCreate,
    db: Annotated[Session, Depends(get_db)],
    user: DpOrAdmin,
):
    if payload.situacao not in SITUACOES:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "situação deve ser 'confirmado' ou 'provisorio'")
    f = FeriadoOperacao(**payload.model_dump())
    db.add(f)
    db.flush()
    _auditar(db, "criar", user, f, {"titulo": f.titulo, "data": str(f.data)})
    db.commit()
    db.refresh(f)
    return f


@router.patch("/{feriado_id}", response_model=FeriadoOut)
def update_feriado(
    feriado_id: uuid.UUID,
    payload: FeriadoUpdate,
    db: Annotated[Session, Depends(get_db)],
    user: DpOrAdmin,
):
    f = _get_or_404(db, feriado_id)
    if payload.situacao is not None and payload.situacao not in SITUACOES:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "situação deve ser 'confirmado' ou 'provisorio'")
    antes = {"titulo": f.titulo, "data": str(f.data), "situacao": f.situacao}
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(f, k, v)
    depois = {"titulo": f.titulo, "data": str(f.data), "situacao": f.situacao}
    _auditar(db, "editar", user, f, {"antes": antes, "depois": depois})
    db.commit()
    db.refresh(f)
    return f


@router.delete("/{feriado_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_feriado(
    feriado_id: uuid.UUID,
    db: Annotated[Session, Depends(get_db)],
    user: DpOrAdmin,
):
    f = _get_or_404(db, feriado_id)
    _auditar(db, "excluir", user, None, {"feriado_id": str(f.id), "titulo": f.titulo, "data": str(f.data)})
    db.delete(f)
    db.commit()


# ---------- Importação CSV ----------

CSV_COLUNAS = {
    "titulo": "titulo",
    "título": "titulo",
    "nome": "titulo",
    "data": "data",
    "escopo": "escopo",
    "estados": "estados",
    "estado": "estados",
    "cidades": "cidades",
    "municipio": "cidades",
    "município": "cidades",
    "modo_operacao": "modo_operacao",
    "modo": "modo_operacao",
    "horario_especial": "horario_especial",
    "horário": "horario_especial",
    "observacao": "observacao_dp",
    "observacao_dp": "observacao_dp",
    "situacao": "situacao",
    "situação": "situacao",
}


def _split_lista(valor: str) -> list[str]:
    return [v.strip() for v in valor.replace(";", ",").split(",") if v.strip()]


@router.post("/importar", response_model=dict)
def importar_csv(
    payload: FeriadoImportPayload,
    db: Annotated[Session, Depends(get_db)],
    user: DpOrAdmin,
):
    """Importa feriados via CSV. Colunas esperadas (aceita ; ou ,):
    titulo;data;escopo;estados;cidades;modo_operacao;horario_especial;situacao
    Datas em AAAA-MM-DD ou DD/MM/AAAA. escopo: nacional|estadual|municipal|facultativo.
    """
    texto = payload.csv.lstrip("\ufeff")
    leitor = csv.DictReader(io.StringIO(texto), delimiter=";" if ";" in texto.splitlines()[0] else ",")
    if leitor.fieldnames is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "CSV vazio ou sem cabeçalho")

    # normaliza nomes de coluna para minúsculas sem acento de chave
    mapa_colunas = {}
    for nome in leitor.fieldnames:
        chave = nome.strip().lower()
        mapa_colunas[nome] = CSV_COLUNAS.get(chave, chave)

    criados, erros = 0, []
    for i, linha in enumerate(leitor, start=2):
        try:
            reg = {mapa_colunas.get(k, k): (v or "").strip() for k, v in linha.items()}
            titulo = reg.get("titulo")
            data_raw = reg.get("data")
            if not titulo or not data_raw:
                erros.append(f"Linha {i}: título e data são obrigatórios")
                continue
            try:
                dt = date.fromisoformat(data_raw)
            except ValueError:
                partes = data_raw.split("/")
                if len(partes) == 3:
                    dt = date(int(partes[2]), int(partes[1]), int(partes[0]))
                else:
                    raise ValueError("formato de data inválido")

            escopo_raw = (reg.get("escopo") or "nacional").lower()
            escopo = HolidayScope(escopo_raw) if escopo_raw in HolidayScope._value2member_map_ else HolidayScope.NACIONAL
            modo_raw = (reg.get("modo_operacao") or "fechado").lower()
            modo = OperationMode(modo_raw) if modo_raw in OperationMode._value2member_map_ else OperationMode.FECHADO
            situacao = reg.get("situacao", "provisorio").lower()
            if situacao not in SITUACOES:
                situacao = "provisorio"

            f = FeriadoOperacao(
                titulo=titulo,
                data=dt,
                escopo=escopo,
                estados=[e.upper() for e in _split_lista(reg.get("estados", ""))],
                cidades=_split_lista(reg.get("cidades", "")),
                modo_operacao=modo,
                horario_especial=reg.get("horario_especial") or None,
                observacao_dp=reg.get("observacao_dp") or None,
                publicado_dp=False,
                situacao=situacao,
            )
            db.add(f)
            db.flush()
            _auditar(db, "importar", user, f, {"linha": i, "titulo": titulo})
            criados += 1
        except Exception as exc:  # noqa: BLE001 — reporta erro por linha sem abortar
            erros.append(f"Linha {i}: {exc}")

    db.commit()
    return {"criados": criados, "erros": erros}


# ---------- Auditoria ----------

@router.get("/auditoria/lista", response_model=list[FeriadoAuditoriaOut])
def listar_auditoria(
    db: Annotated[Session, Depends(get_db)],
    _: DpOrAdmin,
    limite: int = Query(default=100, le=500),
):
    rows = db.scalars(
        select(FeriadoAuditoria).order_by(FeriadoAuditoria.created_at.desc()).limit(limite)
    ).all()
    return [
        FeriadoAuditoriaOut(
            id=a.id,
            feriado_id=a.feriado_id,
            acao=a.acao,
            detalhes=a.detalhes or {},
            created_at=a.created_at,
            usuario_nome=a.usuario.nome if a.usuario else None,
            feriado_titulo=a.feriado.titulo if a.feriado else None,
        )
        for a in rows
    ]
