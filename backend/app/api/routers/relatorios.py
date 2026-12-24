from datetime import date, datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.deps import CurrentUser, DpOrAdmin, StaffUser, get_db
from app.models.analytics import EventoAnalytics
from app.models.documento import Documento
from app.models.holerite import Holerite
from app.models.publicacao import (
    Aprovacao,
    Comentario,
    ConfirmacaoEntidade,
    ConfirmacaoLeitura,
    CurtidaPublicacao,
    Publicacao,
    PublicationStatus,
)
from app.models.unidade import Unidade
from app.models.usuario import Usuario
from app.services import cache

router = APIRouter(prefix="/relatorios", tags=["relatorios"])

CACHE_TTL = 300  # 5 min

try:
    from zoneinfo import ZoneInfo

    TZ_LOCAL = ZoneInfo("America/Maceio")
except Exception:  # pragma: no cover - fallback sem tzdata
    TZ_LOCAL = timezone(timedelta(hours=-3))


@router.get("/dashboard")
def dashboard(
    db: Annotated[Session, Depends(get_db)],
    user: StaffUser,
):
    """Métricas executivas do painel admin — cacheado no Redis."""
    cache_key = "relatorios:dashboard"
    cached = cache.cache_get(cache_key)
    if cached:
        return cached

    total_usuarios = db.scalar(select(func.count()).select_from(Usuario).where(Usuario.ativo.is_(True))) or 0
    publicados = db.scalar(
        select(func.count()).select_from(Publicacao).where(Publicacao.status == PublicationStatus.PUBLICADO)
    ) or 0
    pendentes_aprovacao = db.scalar(
        select(func.count()).select_from(Publicacao).where(
            Publicacao.status == PublicationStatus.AGUARDANDO_APROVACAO
        )
    ) or 0
    total_holerites = db.scalar(select(func.count()).select_from(Holerite)) or 0

    from app.models.unidade import Unidade

    contagens = dict(
        db.execute(
            select(Usuario.unidade_id, func.count())
            .where(Usuario.ativo.is_(True))
            .group_by(Usuario.unidade_id)
        ).all()
    )
    nomes = {u.id: u.nome for u in db.scalars(select(Unidade)).all()}
    por_unidade = [
        {"unidade": nomes.get(uid, "Sem unidade"), "total": total}
        for uid, total in contagens.items()
    ]

    data = {
        "total_usuarios": total_usuarios,
        "publicacoes_publicadas": publicados,
        "publicacoes_pendentes": pendentes_aprovacao,
        "holerites_emitidos": total_holerites,
        "por_unidade": por_unidade,
        "gerado_em": date.today().isoformat(),
    }
    cache.cache_set(cache_key, data, CACHE_TTL)
    return data


@router.get("/leitura-comunicados")
def leitura_comunicados(
    db: Annotated[Session, Depends(get_db)],
    user: DpOrAdmin,
    dias: int = Query(default=30, le=365),
):
    """Taxa de leitura de comunicados que exigem confirmação, por publicação."""
    limite = date.today() - timedelta(days=dias)
    pubs = db.scalars(
        select(Publicacao).where(
            Publicacao.exige_confirmacao_leitura.is_(True),
            Publicacao.status == PublicationStatus.PUBLICADO,
        )
    ).all()

    resultado = []
    for p in pubs:
        leituras = db.scalar(
            select(func.count()).select_from(ConfirmacaoLeitura).where(
                ConfirmacaoLeitura.entidade == ConfirmacaoEntidade.PUBLICACAO,
                ConfirmacaoLeitura.entidade_id == p.id,
            )
        ) or 0
        resultado.append({
            "publicacao_id": str(p.id),
            "titulo": p.titulo,
            "publicado_em": p.publicado_em.isoformat() if p.publicado_em else None,
            "confirmacoes": leituras,
        })
    return {"dias": dias, "publicacoes": resultado}


@router.post("/cache/invalidar")
def invalidar_cache(_: CurrentUser):
    removidas = cache.cache_delete_pattern("relatorios:*")
    return {"ok": True, "chaves_removidas": removidas}


# ---------- Relatórios executivos (dados reais) ----------

_PERIODOS = {"7d": 7, "30d": 30, "90d": 90, "12m": 365}
_MESES_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]


def _pct_fmt(valor: float) -> str:
    return f"{valor:+.1f}%".replace(".", ",")


def _pp_fmt(valor: float) -> str:
    return f"{valor:+.1f}".replace(".", ",") + " p.p."


def _fmt_horas_seg(seg: float | None) -> str:
    if not seg:
        return "—"
    minutos = seg / 60
    if minutos < 60:
        return f"{minutos:.0f}m"
    horas = minutos / 60
    return f"{horas:.1f}h".replace(".", ",")


def _carregar_base(db: Session):
    usuarios = db.scalars(select(Usuario).where(Usuario.ativo.is_(True))).all()
    unidades = db.scalars(select(Unidade)).all()
    pubs = db.scalars(
        select(Publicacao).where(Publicacao.status == PublicationStatus.PUBLICADO)
    ).all()
    docs = db.scalars(select(Documento)).all()
    eventos = db.scalars(select(EventoAnalytics)).all()
    confirmacoes = db.scalars(select(ConfirmacaoLeitura)).all()
    curtidas = db.scalars(select(CurtidaPublicacao)).all()
    comentarios = db.scalars(select(Comentario)).all()
    return usuarios, unidades, pubs, docs, eventos, confirmacoes, curtidas, comentarios


def _bucket_key(dt: datetime, periodo: str) -> str:
    local = dt.astimezone(TZ_LOCAL) if dt.tzinfo else dt.replace(tzinfo=timezone.utc).astimezone(TZ_LOCAL)
    if periodo == "12m":
        return f"{_MESES_PT[local.month - 1]}/{local.year % 100:02d}"
    if periodo == "90d":
        iso = local.isocalendar()
        return f"Sem {iso[1]}"
    if periodo == "30d":
        iso = local.isocalendar()
        return f"Sem {iso[1]}"
    return ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][local.weekday()]


def _periodo_bounds(dias: int) -> tuple[datetime, datetime]:
    agora = datetime.now(timezone.utc)
    return agora - timedelta(days=dias), agora


def _series_periodo(db: Session, periodo: str, usuarios, eventos, confirmacoes, curtidas, comentarios):
    dias = _PERIODOS[periodo]
    ini, fim = _periodo_bounds(dias)
    ini_ant, fim_ant = _periodo_bounds(dias * 2)
    ini_ant, fim_ant = ini_ant, ini  # período anterior = janela imediatamente anterior

    def conta(inicio, fim_):
        ev = [e for e in eventos if e.criado_em and inicio <= e.criado_em < fim_]
        views = sum(1 for e in ev if e.tipo == "page_view")
        clicks = sum(1 for e in ev if e.tipo == "system_click")
        inter = (
            clicks
            + sum(1 for c in curtidas if c.curtido_em and inicio <= c.curtido_em < fim_)
            + sum(1 for c in comentarios if c.created_at and inicio <= c.created_at < fim_)
        )
        leituras = sum(
            1 for cf in confirmacoes if cf.confirmado_em and inicio <= cf.confirmado_em < fim_
        )
        ativos = len({e.usuario_id for e in ev if e.tipo == "page_view" and e.usuario_id})
        return views, inter, leituras, ativos

    v, i, l, a = conta(ini, fim)
    v0, i0, l0, a0 = conta(ini_ant, fim_ant)
    total_usuarios = max(len(usuarios), 1)

    # buckets ordenados
    buckets: dict[str, dict] = {}
    ordem: list[str] = []
    for e in eventos:
        if not e.criado_em or not (ini <= e.criado_em < fim):
            continue
        k = _bucket_key(e.criado_em, periodo)
        if k not in buckets:
            buckets[k] = {"visualizacoes": 0, "interacoes": 0, "leituras": 0, "usuarios": set()}
            ordem.append(k)
    for c in curtidas:
        if c.curtido_em and ini <= c.curtido_em < fim:
            k = _bucket_key(c.curtido_em, periodo)
            buckets.setdefault(k, {"visualizacoes": 0, "interacoes": 0, "leituras": 0, "usuarios": set()})
            buckets[k]["interacoes"] += 1
            if k not in ordem:
                ordem.append(k)
    for c in comentarios:
        if c.created_at and ini <= c.created_at < fim:
            k = _bucket_key(c.created_at, periodo)
            buckets.setdefault(k, {"visualizacoes": 0, "interacoes": 0, "leituras": 0, "usuarios": set()})
            buckets[k]["interacoes"] += 1
            if k not in ordem:
                ordem.append(k)
    for cf in confirmacoes:
        if cf.confirmado_em and ini <= cf.confirmado_em < fim:
            k = _bucket_key(cf.confirmado_em, periodo)
            buckets.setdefault(k, {"visualizacoes": 0, "interacoes": 0, "leituras": 0, "usuarios": set()})
            buckets[k]["leituras"] += 1
            if k not in ordem:
                ordem.append(k)
    for e in eventos:
        if not e.criado_em or not (ini <= e.criado_em < fim):
            continue
        k = _bucket_key(e.criado_em, periodo)
        b = buckets.setdefault(k, {"visualizacoes": 0, "interacoes": 0, "leituras": 0, "usuarios": set()})
        if e.tipo == "page_view":
            b["visualizacoes"] += 1
            if e.usuario_id:
                b["usuarios"].add(e.usuario_id)
        elif e.tipo in ("system_click", "engajamento"):
            b["interacoes"] += 1
        if k not in ordem:
            ordem.append(k)

    # ordena buckets cronologicamente quando possível
    if periodo == "7d":
        dia_ordem = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]
        ordem = [k for k in dia_ordem if k in buckets] or sorted(ordem)
    else:
        ordem = sorted(set(ordem), key=lambda k: (int(''.join(ch for ch in k if ch.isdigit()) or 0), k))

    series = [
        {
            "periodo": k,
            "visualizacoes": buckets[k]["visualizacoes"],
            "interacoes": buckets[k]["interacoes"],
            "leituras": buckets[k]["leituras"],
            "ativosPct": round(len(buckets[k]["usuarios"]) / total_usuarios * 100) if total_usuarios else 0,
        }
        for k in ordem
    ]

    # médias
    durs = [e.duracao_seg for e in eventos if e.tipo == "page_view" and e.duracao_seg and ini <= e.criado_em < fim]
    avg_time = sum(durs) / len(durs) if durs else None

    # tempo médio de leitura de comunicados (publicado_em -> confirmado_em)
    pubs_ids = {str(p.id) for p in db.scalars(select(Publicacao).where(Publicacao.exige_confirmacao_leitura.is_(True))).all()}
    tempos = []
    for cf in confirmacoes:
        if cf.entidade == ConfirmacaoEntidade.PUBLICACAO and str(cf.entidade_id) in pubs_ids and cf.confirmado_em:
            pub = db.get(Publicacao, cf.entidade_id)
            if pub and pub.publicado_em and cf.confirmado_em > pub.publicado_em:
                tempos.append((cf.confirmado_em - pub.publicado_em).total_seconds() / 3600)
    avg_read_h = sum(tempos) / len(tempos) if tempos else None

    active_rate = a / total_usuarios * 100 if total_usuarios else 0
    return {
        "label": {"7d": "Últimos 7 dias", "30d": "Últimos 30 dias", "90d": "Últimos 90 dias", "12m": "Últimos 12 meses"}[periodo],
        "viewsDelta": _pct_fmt((v - v0) / v0 * 100) if v0 else "—",
        "interactionsDelta": _pct_fmt((i - i0) / i0 * 100) if i0 else "—",
        "readRateDelta": _pp_fmt((l / max(v, 1) * 100) - (l0 / max(v0, 1) * 100)),
        "activeRatePct": round(active_rate, 1),
        "activeRateDelta": _pp_fmt(active_rate - (a0 / total_usuarios * 100)),
        "avgTimeOnPortal": _fmt_horas_seg(avg_time),
        "avgReadTimeHours": f"{avg_read_h:.1f}h".replace(".", ",") if avg_read_h else "—",
        "ssoClicks": sum(1 for e in eventos if e.tipo == "system_click" and e.criado_em and ini <= e.criado_em < fim),
        "ssoDelta": "—",
        "series": series,
    }


@router.get("/periodo")
def relatorio_periodo(
    db: Annotated[Session, Depends(get_db)],
    _: StaffUser,
    periodo: str = Query(default="30d", pattern="^(7d|30d|90d|12m)$"),
):
    cache_key = f"relatorios:periodo:{periodo}"
    cached = cache.cache_get(cache_key)
    if cached:
        return cached
    usuarios, _unidades, _pubs, _docs, eventos, confirmacoes, curtidas, comentarios = _carregar_base(db)
    data = _series_periodo(db, periodo, usuarios, eventos, confirmacoes, curtidas, comentarios)
    cache.cache_set(cache_key, data, CACHE_TTL)
    return data


@router.get("/unidades")
def relatorio_unidades(
    db: Annotated[Session, Depends(get_db)],
    _: StaffUser,
):
    cache_key = "relatorios:unidades"
    cached = cache.cache_get(cache_key)
    if cached:
        return cached

    usuarios, unidades, pubs, docs, eventos, confirmacoes, curtidas, comentarios = _carregar_base(db)
    ini, _fim = _periodo_bounds(30)

    pubs_exigem = [p for p in pubs if p.exige_confirmacao_leitura]
    docs_exigem = [d for d in docs if d.obrigatorio or d.exige_confirmacao_leitura]

    out = []
    for un in unidades:
        membros = [u for u in usuarios if u.unidade_id == un.id]
        headcount = len(membros)
        ids = {u.id for u in membros}

        pubs_un = [p for p in pubs_exigem if _pub_visivel_unidade(p, un)] if headcount else []

        conf_pub = [
            c for c in confirmacoes
            if c.entidade == ConfirmacaoEntidade.PUBLICACAO and c.usuario_id in ids
        ]
        conf_doc = [
            c for c in confirmacoes
            if c.entidade == ConfirmacaoEntidade.DOCUMENTO and c.usuario_id in ids
        ]

        ev_un = [e for e in eventos if e.usuario_id in ids and e.criado_em and e.criado_em >= ini]
        ativos = len({e.usuario_id for e in ev_un if e.tipo == "page_view"})
        inter = (
            sum(1 for e in ev_un if e.tipo in ("system_click", "engajamento"))
            + sum(1 for c in curtidas if c.usuario_id in ids and c.curtido_em and c.curtido_em >= ini)
            + sum(1 for c in comentarios if c.autor_id in ids and c.created_at and c.created_at >= ini)
        )
        sso_users = {e.usuario_id for e in ev_un if e.tipo == "system_click"}

        esperado = len(pubs_un) * headcount
        read_rate = round(len(conf_pub) / esperado * 100, 1) if esperado else 0.0
        docs_esperado = len(docs_exigem) * headcount
        docs_rate = round(len(conf_doc) / docs_esperado * 100, 1) if docs_esperado else 0.0

        pendentes = 0
        for p in pubs_un:
            confirmados = sum(1 for c in conf_pub if c.entidade_id == p.id)
            pendentes += max(0, headcount - confirmados)

        tempos = []
        pub_por_id = {p.id: p for p in pubs}
        for c in conf_pub:
            pub = pub_por_id.get(c.entidade_id)
            if pub and pub.publicado_em and c.confirmado_em and c.confirmado_em > pub.publicado_em:
                tempos.append((c.confirmado_em - pub.publicado_em).total_seconds() / 3600)
        avg_resp = round(sum(tempos) / len(tempos), 1) if tempos else 0.0

        out.append({
            "id": str(un.id),
            "unit": un.nome,
            "shortLabel": f"{(un.marca or 'JRCA').split()[0]} {un.cidade[:3].upper() if un.cidade else ''}".strip(),
            "brand": un.marca or "JRCA",
            "city": un.cidade or "",
            "state": un.estado or "",
            "headcount": headcount,
            "activeUsersPct": round(ativos / headcount * 100, 1) if headcount else 0.0,
            "readRate": min(read_rate, 100.0),
            "engagementRate": round(min(inter / headcount * 100, 100.0), 1) if headcount else 0.0,
            "mandatoryDocsRate": min(docs_rate, 100.0),
            "systemsAdoptionPct": round(len(sso_users) / headcount * 100, 1) if headcount else 0.0,
            "pendingConfirmations": pendentes,
            "avgResponseHours": avg_resp,
        })

    data = {"unidades": out}
    cache.cache_set(cache_key, data, CACHE_TTL)
    return data


@router.get("/conteudo")
def relatorio_conteudo(
    db: Annotated[Session, Depends(get_db)],
    _: StaffUser,
):
    cache_key = "relatorios:conteudo"
    cached = cache.cache_get(cache_key)
    if cached:
        return cached

    _usuarios, _unidades, pubs, _docs, _eventos, confirmacoes, _c, _cm = _carregar_base(db)
    total_usuarios = db.scalar(select(func.count()).select_from(Usuario).where(Usuario.ativo.is_(True))) or 1

    por_cat: dict[str, dict] = {}
    for p in pubs:
        cat = p.categoria or "Outros"
        b = por_cat.setdefault(cat, {"categoria": cat, "publicacoes": 0, "leituras": 0, "views": 0})
        b["publicacoes"] += 1
        b["views"] += p.visualizacoes or 0
        if p.exige_confirmacao_leitura:
            b["leituras"] += sum(
                1 for c in confirmacoes
                if c.entidade == ConfirmacaoEntidade.PUBLICACAO and c.entidade_id == p.id
            )

    data = [
        {
            "categoria": b["categoria"],
            "publicacoes": b["publicacoes"],
            "leitura": round(min(b["leituras"] / (b["publicacoes"] * total_usuarios) * 100, 100), 1) if b["publicacoes"] else 0,
            "mediaViews": round(b["views"] / b["publicacoes"], 1) if b["publicacoes"] else 0,
        }
        for b in sorted(por_cat.values(), key=lambda x: -x["publicacoes"])
    ]
    resp = {"categorias": data}
    cache.cache_set(cache_key, resp, CACHE_TTL)
    return resp


@router.get("/canais")
def relatorio_canais(
    db: Annotated[Session, Depends(get_db)],
    _: StaffUser,
):
    cache_key = "relatorios:canais"
    cached = cache.cache_get(cache_key)
    if cached:
        return cached

    _u, _un, _p, _d, eventos, _cf, _c, _cm = _carregar_base(db)
    ini, _fim = _periodo_bounds(30)
    cores = {"mobile": "#1d4ed8", "desktop": "#0f172a", "tablet": "#64748b"}
    nomes = {"mobile": "Celular", "desktop": "Desktop", "tablet": "Tablet"}
    cont: dict[str, int] = {}
    for e in eventos:
        if e.tipo == "page_view" and e.criado_em and e.criado_em >= ini:
            key = e.dispositivo if e.dispositivo in nomes else "desktop"
            cont[key] = cont.get(key, 0) + 1
    total = sum(cont.values()) or 1
    data = [
        {"name": nomes[k], "value": round(v / total * 100), "sessions": v, "color": cores[k]}
        for k, v in sorted(cont.items(), key=lambda x: -x[1])
    ]
    resp = {"canais": data}
    cache.cache_set(cache_key, resp, CACHE_TTL)
    return resp


@router.get("/departamentos")
def relatorio_departamentos(
    db: Annotated[Session, Depends(get_db)],
    _: StaffUser,
):
    cache_key = "relatorios:departamentos"
    cached = cache.cache_get(cache_key)
    if cached:
        return cached

    usuarios, _unidades, pubs, docs, eventos, confirmacoes, curtidas, comentarios = _carregar_base(db)
    ini, _fim = _periodo_bounds(30)
    pubs_exigem_ids = {p.id for p in pubs if p.exige_confirmacao_leitura}
    docs_exigem_ids = {d.id for d in docs if d.obrigatorio or d.exige_confirmacao_leitura}

    por_depto: dict[str, list] = {}
    for u in usuarios:
        por_depto.setdefault(u.departamento or "Sem departamento", []).append(u)

    out = []
    for depto, membros in por_depto.items():
        headcount = len(membros)
        ids = {u.id for u in membros}
        conf_pub = [c for c in confirmacoes if c.entidade == ConfirmacaoEntidade.PUBLICACAO and c.usuario_id in ids]
        conf_doc = [c for c in confirmacoes if c.entidade == ConfirmacaoEntidade.DOCUMENTO and c.usuario_id in ids]
        ev = [e for e in eventos if e.usuario_id in ids and e.criado_em and e.criado_em >= ini]
        inter = (
            sum(1 for e in ev if e.tipo in ("system_click", "engajamento"))
            + sum(1 for c in curtidas if c.usuario_id in ids and c.curtido_em and c.curtido_em >= ini)
            + sum(1 for c in comentarios if c.autor_id in ids and c.created_at and c.created_at >= ini)
        )
        sso_users = {e.usuario_id for e in ev if e.tipo == "system_click"}

        esperado_pub = len(pubs_exigem_ids) * headcount
        esperado_doc = len(docs_exigem_ids) * headcount
        out.append({
            "department": depto,
            "headcount": headcount,
            "readRate": round(min(len(conf_pub) / esperado_pub * 100, 100), 1) if esperado_pub else 0.0,
            "engagementRate": round(min(inter / headcount * 100, 100), 1) if headcount else 0.0,
            "docsRate": round(min(len(conf_doc) / esperado_doc * 100, 100), 1) if esperado_doc else 0.0,
            "ssoRate": round(len(sso_users) / headcount * 100, 1) if headcount else 0.0,
        })

    out.sort(key=lambda x: -x["headcount"])
    data = {"departamentos": out}
    cache.cache_set(cache_key, data, CACHE_TTL)
    return data


@router.get("/turnos")
def relatorio_turnos(
    db: Annotated[Session, Depends(get_db)],
    _: StaffUser,
):
    cache_key = "relatorios:turnos"
    cached = cache.cache_get(cache_key)
    if cached:
        return cached

    usuarios, _unidades, pubs, _docs, eventos, confirmacoes, curtidas, comentarios = _carregar_base(db)
    ini, _fim = _periodo_bounds(30)
    pubs_exigem_ids = {p.id for p in pubs if p.exige_confirmacao_leitura}

    por_turno: dict[str, list] = {}
    for u in usuarios:
        por_turno.setdefault(u.turno or "Sem turno", []).append(u)

    out = []
    for turno, membros in por_turno.items():
        ids = {u.id for u in membros}
        headcount = len(membros)
        conf = [c for c in confirmacoes if c.entidade == ConfirmacaoEntidade.PUBLICACAO and c.usuario_id in ids]
        ev = [e for e in eventos if e.usuario_id in ids and e.criado_em and e.criado_em >= ini]
        inter = (
            sum(1 for e in ev if e.tipo in ("system_click", "engajamento"))
            + sum(1 for c in curtidas if c.usuario_id in ids and c.curtido_em and c.curtido_em >= ini)
            + sum(1 for c in comentarios if c.autor_id in ids and c.created_at and c.created_at >= ini)
        )
        esperado = len(pubs_exigem_ids) * headcount
        out.append({
            "turno": turno,
            "leitura": round(min(len(conf) / esperado * 100, 100), 1) if esperado else 0.0,
            "engajamento": round(min(inter / headcount * 100, 100), 1) if headcount else 0.0,
        })

    ordem = ["Manhã", "Comercial", "Tarde", "Noite"]
    out.sort(key=lambda x: ordem.index(x["turno"]) if x["turno"] in ordem else 99)
    data = {"turnos": out}
    cache.cache_set(cache_key, data, CACHE_TTL)
    return data


@router.get("/atividade")
def relatorio_atividade(
    db: Annotated[Session, Depends(get_db)],
    _: StaffUser,
):
    cache_key = "relatorios:atividade"
    cached = cache.cache_get(cache_key)
    if cached:
        return cached

    pubs = db.scalars(select(Publicacao).order_by(Publicacao.created_at.desc()).limit(10)).all()
    aprovacoes = db.scalars(select(Aprovacao).order_by(Aprovacao.created_at.desc()).limit(6)).all()
    docs = db.scalars(select(Documento).order_by(Documento.updated_at.desc()).limit(6)).all()

    itens = []
    for p in pubs[:6]:
        aud = p.audiencia or {}
        escopo = "Toda a rede" if aud.get("scope") != "custom" else ", ".join(
            (aud.get("units") or [])[:3]
        ) or "Segmentada"
        itens.append({
            "id": f"pub-{p.id}",
            "category": "Publicação" if p.kind.value == "mural" else "Comunicado",
            "text": f"{p.autor.nome if p.autor else 'Sistema'} publicou \"{p.titulo}\"",
            "scope": escopo,
            "time": _fmt_tempo(p.created_at),
            "_ts": p.created_at,
        })
    for a in aprovacoes[:4]:
        itens.append({
            "id": f"apr-{a.id}",
            "category": "Aprovação",
            "text": f"{a.solicitante.nome if a.solicitante else 'Usuário'} enviou \"{a.titulo}\" para validação",
            "scope": "Portal",
            "time": _fmt_tempo(a.created_at),
            "_ts": a.created_at,
        })
    for d in docs[:4]:
        itens.append({
            "id": f"doc-{d.id}",
            "category": "Documento",
            "text": f"Documento \"{d.titulo}\" atualizado para v{d.versao_atual}",
            "scope": "Leitura obrigatória" if (d.obrigatorio or d.exige_confirmacao_leitura) else "Todos",
            "time": _fmt_tempo(d.updated_at),
            "_ts": d.updated_at,
        })

    itens.sort(key=lambda x: x["_ts"] or datetime.min.replace(tzinfo=timezone.utc), reverse=True)
    for it in itens:
        it.pop("_ts", None)
    data = {"atividades": itens[:8]}
    cache.cache_set(cache_key, data, CACHE_TTL)
    return data


def _fmt_tempo(dt: datetime | None) -> str:
    if not dt:
        return "—"
    local = dt.astimezone(TZ_LOCAL) if dt.tzinfo else dt.replace(tzinfo=timezone.utc).astimezone(TZ_LOCAL)
    agora = datetime.now(TZ_LOCAL)
    hhmm = local.strftime("%H:%M")
    if local.date() == agora.date():
        return f"Hoje, {hhmm}"
    if local.date() == (agora - timedelta(days=1)).date():
        return f"Ontem, {hhmm}"
    return f"{local.day:02d}/{local.month:02d}, {hhmm}"


def _pub_visivel_unidade(pub: Publicacao, unidade: Unidade) -> bool:
    """Aproximação por unidade: considera apenas o critério 'units' da audiência."""
    aud = pub.audiencia or {}
    if aud.get("scope") != "custom":
        return True
    units = aud.get("units") or []
    return not units or unidade.nome in units
