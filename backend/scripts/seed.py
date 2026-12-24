"""Seed inicial: 22 unidades JRCA, usuários demo, config do portal e dados de exemplo.

Uso:
    cd backend
    python -m scripts.seed
"""

import os
import sys
import unicodedata
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import func, select  # noqa: E402

from app.core.config import get_settings  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.db.base import Base, engine  # noqa: E402
from app.db.session import SessionLocal  # noqa: E402
from app.models.auditoria import AuditoriaLog  # noqa: E402
from app.models.banner import Banner  # noqa: E402
from app.models.campanha import Campanha, CampanhaOpcao, SistemaCorporativo  # noqa: E402
from app.models.documento import Documento, DocumentoVersao  # noqa: E402
from app.models.feed_topic import FeedTopic  # noqa: E402
from app.models.feriado import FeriadoOperacao, HolidayScope, OperationMode  # noqa: E402
from app.models.agenda import (  # noqa: E402
    EventoCorporativo,
    EventCategory,
    ParticipacaoEvento,
    ReservaSala,
    SalaReuniao,
)
from app.models.holerite import Holerite  # noqa: E402
from app.models.mensagem import Conversa, Mensagem, Notificacao  # noqa: E402
from app.models.portal import PortalConfig, WidgetHomepage  # noqa: E402
from app.models.publicacao import (  # noqa: E402
    Comentario,
    Publicacao,
    PublicationKind,
    PublicationPriority,
    PublicationStatus,
)  # noqa: E402
from app.models.unidade import Unidade  # noqa: E402
from app.models.usuario import UserRole, Usuario  # noqa: E402

settings = get_settings()

UNIDADES = [
    # (nome, estado, cidade, marca)
    ("Matriz Grupo JRCA — Maceió", "AL", "Maceió", "Matriz"),
    ("Volkswagen JRCA — Maceió", "AL", "Maceió", "Volkswagen"),
    ("BYD JRCA Mangabeiras — Maceió", "AL", "Maceió", "BYD"),
    ("BYD JRCA Gruta — Maceió", "AL", "Maceió", "BYD"),
    ("Nissan JRCA — Maceió", "AL", "Maceió", "Nissan"),
    ("Nissan JRCA — Arapiraca", "AL", "Arapiraca", "Nissan"),
    ("Mitsubishi JRCA — Maceió", "AL", "Maceió", "Mitsubishi"),
    ("Mitsubishi JRCA — Arapiraca", "AL", "Arapiraca", "Mitsubishi"),
    ("Triumph JRCA — Maceió", "AL", "Maceió", "Triumph"),
    ("Bajaj JRCA — Maceió", "AL", "Maceió", "Bajaj"),
    ("Bajaj JRCA — Arapiraca", "AL", "Arapiraca", "Bajaj"),
    ("JRCA Seminovos — Maceió", "AL", "Maceió", "Seminovos"),
    ("JRCA Seminovos — Arapiraca", "AL", "Arapiraca", "Seminovos"),
    ("JRCA Consórcios — Maceió", "AL", "Maceió", "Consórcios"),
    ("JRCA Assinaturas — Maceió", "AL", "Maceió", "Assinaturas"),
    ("Mitsubishi JRCA — Campina Grande", "PB", "Campina Grande", "Mitsubishi"),
    ("JRCA Seminovos — Campina Grande", "PB", "Campina Grande", "Seminovos"),
    ("Bajaj JRCA — João Pessoa", "PB", "João Pessoa", "Bajaj"),
    ("Ford JRCA — Parnamirim", "RN", "Parnamirim", "Ford"),
    ("Ford JRCA — Mossoró", "RN", "Mossoró", "Ford"),
    ("Bajaj JRCA — Petrolina", "PE", "Petrolina", "Bajaj"),
    ("Bajaj JRCA — Manaus", "AM", "Manaus", "Bajaj"),
]

DEPARTAMENTOS = [
    "Comunicação Interna",
    "Gente e Cultura",
    "Operações e Lojas",
    "Pós-Venda e Oficina",
    "Consórcios e Assinaturas",
    "Logística",
    "Tecnologia",
    "Financeiro",
    "Comercial",
    "Diretoria Executiva",
    "Marketing",
    "Administrativo",
]

# departamentos legados -> taxonomia atual (normalização de registros antigos)
LEGACY_DEPT = {
    "Recursos Humanos": "Gente e Cultura",
    "Comercial e Vendas": "Comercial",
    "Pós-vendas e Serviços": "Pós-Venda e Oficina",
}

CATEGORIAS_POST = [
    "Comunicado Institucional",
    "Notícia",
    "Campanha Interna",
    "Resultados e Metas",
    "Evento Corporativo",
    "Comunicado Urgente",
    "Vídeo da Diretoria",
    "Destaque da Semana",
]


# ---------------------------------------------------------------------------
# Geração de colaboradores (port do generateEmployees.ts do frontend mock)
# ---------------------------------------------------------------------------

FIRST_NAMES = [
    'Ana', 'Carlos', 'Bruno', 'Patrícia', 'Diego', 'Aline', 'Marcos', 'Larissa', 'Felipe', 'Vanessa',
    'Eduardo', 'Bianca', 'Gustavo', 'Renata', 'Rodrigo', 'Isabela', 'Henrique', 'Tatiana', 'André', 'Natália',
    'Vitor', 'Carolina', 'Leonardo', 'Letícia', 'Matheus', 'Sabrina', 'João', 'Priscila', 'Pedro', 'Jéssica',
    'Danilo', 'Monique', 'Caio', 'Daniela', 'Fábio', 'Amanda', 'Marcelo', 'Fernanda', 'Alexandre', 'Simone',
    'Igor', 'Débora', 'Wellington', 'Raquel', 'Everton', 'Cláudia', 'Ruan', 'Thais', 'Samuel', 'Luana',
    'Guilherme', 'Elaine', 'Leandro', 'Flávia', 'Paulo', 'Michele', 'Sérgio', 'Cíntia', 'Anderson', 'Kátia',
]

LAST_NAMES = [
    'Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira', 'Lima', 'Gomes',
    'Costa', 'Ribeiro', 'Martins', 'Carvalho', 'Almeida', 'Lopes', 'Soares', 'Fernandes', 'Vieira', 'Barbosa',
    'Rocha', 'Dias', 'Nascimento', 'Andrade', 'Moreira', 'Nunes', 'Marques', 'Machado', 'Mendes', 'Freitas',
    'Cardoso', 'Ramos', 'Gonçalves', 'Santana', 'Teixeira', 'Araújo', 'Melo', 'Cavalcante', 'Tavares', 'Bezerra',
]

ROLE_BY_DEPT: dict[str, list[tuple[str, str]]] = {
    'Operações e Lojas': [
        ('Consultor de Vendas', 'Showroom Novos'),
        ('Consultor de Seminovos', 'Showroom Seminovos'),
        ('Recepcionista de Showroom', 'Atendimento'),
        ('Assistente de Faturamento', 'Backoffice Loja'),
        ('Avaliador de Veículos', 'Captação'),
        ('Entregador Técnico', 'Entrega Técnica'),
    ],
    'Pós-Venda e Oficina': [
        ('Técnico Automotivo', 'Oficina Mecânica'),
        ('Consultor Técnico', 'Recepção de Oficina'),
        ('Mecânico Especialista', 'Diagnóstico'),
        ('Auxiliar de Peças', 'Estoque de Peças'),
        ('Instalador de Acessórios', 'Estética e Acessórios'),
        ('Garantista', 'Garantia de Fábrica'),
    ],
    'Comercial': [
        ('Executivo de Vendas Diretas', 'Frotistas e PCD'),
        ('Analista de CRM', 'Pré-Vendas Digital'),
        ('Especialista BDC', 'Leads e Atendimento'),
        ('Consultor F&I', 'Financiamento e Seguros'),
    ],
    'Consórcios e Assinaturas': [
        ('Consultor de Consórcios', 'Captação de Cotas'),
        ('Especialista de Assinaturas', 'Mobilidade JRCA'),
        ('Analista de Pós-Vendas Consórcio', 'Contemplação'),
    ],
    'Financeiro': [
        ('Analista Contábil', 'Contabilidade'),
        ('Assistente de Caixa', 'Tesouraria'),
        ('Analista de Contas a Pagar', 'Financeiro'),
        ('Analista Fiscal', 'Tributário'),
    ],
    'Logística': [
        ('Assistente de Pátio', 'Logística de Veículos'),
        ('Conferente de Expedição', 'Expedição de Peças'),
        ('Motorista de Traslado', 'Transferência entre Lojas'),
    ],
    'Gente e Cultura': [
        ('Assistente de DP', 'Folha e Ponto'),
        ('Analista de Recrutamento', 'Atração e Seleção'),
        ('Analista de Benefícios', 'Benefícios'),
    ],
    'Tecnologia': [
        ('Analista de Suporte TI', 'Service Desk'),
        ('Desenvolvedor Full-Stack', 'Sistemas Internos'),
        ('Analista de Infraestrutura', 'Redes e Segurança'),
    ],
    'Comunicação Interna': [
        ('Social Media Interno', 'Marca e Endomarketing'),
        ('Analista de Eventos', 'Eventos e Campanhas'),
    ],
    'Marketing': [
        ('Analista de Marketing', 'Marketing Digital'),
        ('Designer Gráfico', 'Identidade Visual'),
        ('Content Writer', 'Conteúdo e Copy'),
    ],
    'Administrativo': [
        ('Assistente Administrativo', 'Apoio Administrativo'),
        ('Analista de Compras', 'Suprimentos'),
        ('Auxiliar de Escritório', 'Escritório Central'),
    ],
}

DDD_POR_UF = {'AL': '82', 'PB': '83', 'RN': '84', 'PE': '87', 'AM': '92'}
GENERATED_SHIFTS = ['Comercial', 'Manhã', 'Tarde', 'Noite']


def _norm_email(s: str) -> str:
    """Equivalente ao normalizeEmailPart do TS: minúsculas, sem acento, só a-z."""
    sem_acento = unicodedata.normalize('NFD', s)
    return ''.join(
        c for c in sem_acento
        if unicodedata.category(c) != 'Mn' and 'a' <= c.lower() <= 'z'
    ).lower()


def _generate_employees(
    unidades: dict[str, Unidade],
    manager_ids: list,
    senha_hash: str,
    existing_count: int,
    target_total: int = 600,
) -> list[Usuario]:
    """Replica o algoritmo determinístico de generateEmployees.ts (~600 colaboradores)."""
    unit_names = list(unidades.keys())
    unit_uf = {nome: u.estado for nome, u in unidades.items()}
    usable_depts = [d for d in DEPARTAMENTOS if d in ROLE_BY_DEPT]
    needed = max(0, target_total - existing_count)
    gerados: list[Usuario] = []

    for i in range(needed):
        idx = i + 1
        first = FIRST_NAMES[(i * 7 + 3) % len(FIRST_NAMES)]
        last1 = LAST_NAMES[(i * 11 + 5) % len(LAST_NAMES)]
        last2 = LAST_NAMES[(i * 13 + 17) % len(LAST_NAMES)]
        full_name = f'{first} {last1} {last2}' if i % 3 == 0 else f'{first} {last1}'

        unit = unit_names[(i * 5 + (0 if i % 7 == 0 else i % 3)) % len(unit_names)]

        dept_bucket = i % 20
        if dept_bucket < 7:
            dept = 'Operações e Lojas'
        elif dept_bucket < 12:
            dept = 'Pós-Venda e Oficina'
        elif dept_bucket < 14:
            dept = 'Comercial'
        elif dept_bucket == 14:
            dept = 'Consórcios e Assinaturas'
        elif dept_bucket == 15:
            dept = 'Financeiro'
        elif dept_bucket == 16:
            dept = 'Logística'
        else:
            dept = usable_depts[i % len(usable_depts)]

        role, sector = ROLE_BY_DEPT.get(dept, ROLE_BY_DEPT['Operações e Lojas'])[i % len(ROLE_BY_DEPT.get(dept, ROLE_BY_DEPT['Operações e Lojas']))]

        shift = (
            GENERATED_SHIFTS[(i * 3) % len(GENERATED_SHIFTS)]
            if dept in ('Operações e Lojas', 'Pós-Venda e Oficina')
            else 'Comercial'
        )

        ddd = DDD_POR_UF.get(unit_uf.get(unit, 'AL'), '82')
        phone_mid = str(8100 + ((i * 73) % 1800)).zfill(4)
        phone_end = str(1000 + ((i * 137) % 8999)).zfill(4)

        b_month = (i * 3 + 1) % 12 + 1
        b_day = 1 + ((i * 5) % 28)
        nasc_year = 1975 + ((i * 7) % 30)

        hire_year = 2018 + (i % 9)
        hire_month = (i * 2) % 12 + 1
        hire_day = (i * 3) % 27 + 1

        slug = f"{_norm_email(first)}.{_norm_email(last1)}{idx}"

        gerados.append(
            Usuario(
                nome=full_name,
                email=f'{slug}@grupojrca.com.br',
                senha_hash=senha_hash,
                role=UserRole.COLABORADOR,
                unidade_id=unidades[unit].id,
                gestor_id=manager_ids[i % len(manager_ids)] if manager_ids else None,
                cargo=role,
                departamento=dept,
                setor=sector,
                turno=shift,
                telefone=f'({ddd}) 9{phone_mid}-{phone_end}',
                ramal=str(2000 + (idx % 6999)),
                data_admissao=date(hire_year, hire_month, hire_day),
                data_nascimento=date(nasc_year, b_month, b_day),
                bio=f'Atuando em {sector} na unidade {unit}, contribuindo diariamente para a excelência no atendimento aos clientes do Grupo JRCA.',
                ativo=(i % 37 != 0),
            )
        )

    return gerados


def seed() -> None:
    Base.metadata.create_all(engine)
    db = SessionLocal()
    try:
        # ---------- Unidades ----------
        unidades: dict[str, Unidade] = {}
        for nome, uf, cidade, marca in UNIDADES:
            u = db.scalar(select(Unidade).where(Unidade.nome == nome))
            if u is None:
                u = Unidade(nome=nome, estado=uf, cidade=cidade, marca=marca)
                db.add(u)
                db.flush()
            unidades[nome] = u

        matriz = unidades["Matriz Grupo JRCA — Maceió"]
        nissan = unidades["Nissan JRCA — Maceió"]

        # ---------- Usuários demo ----------
        admin_pass = hash_password(settings.seed_admin_password)
        user_pass = hash_password(settings.seed_user_password)

        def get_user(email: str) -> Usuario | None:
            return db.scalar(select(Usuario).where(Usuario.email == email))

        admin = get_user("admin@jrca.com")
        if admin is None:
            admin = Usuario(
                nome="Ricardo Nogueira",
                email="admin@jrca.com",
                senha_hash=admin_pass,
                role=UserRole.ADMINISTRADOR,
                unidade_id=matriz.id,
                cargo="Diretor de Tecnologia",
                departamento="Tecnologia",
                data_admissao=date(2015, 3, 10),
                bio="Administrador do portal corporativo do Grupo JRCA.",
            )
            db.add(admin)
            db.flush()

        dp = get_user("dp@jrca.com")
        if dp is None:
            dp = Usuario(
                nome="Mariana Alves",
                email="dp@jrca.com",
                senha_hash=user_pass,
                role=UserRole.ANALISTA_DP,
                unidade_id=matriz.id,
                cargo="Analista de DP",
                departamento="Gente e Cultura",
                data_admissao=date(2020, 8, 1),
            )
            db.add(dp)
            db.flush()

        gestor = get_user("gestor@nissan-jrca.com")
        if gestor is None:
            gestor = Usuario(
                nome="Carlos Menezes",
                email="gestor@nissan-jrca.com",
                senha_hash=user_pass,
                role=UserRole.GESTOR,
                unidade_id=nissan.id,
                cargo="Gerente de Loja",
                departamento="Operações e Lojas",
                turno="Comercial",
                data_admissao=date(2019, 5, 20),
                bio="Responsável pela operação da Nissan JRCA Maceió.",
            )
            db.add(gestor)
            db.flush()

        demo = get_user("colaborador@jrca.com")
        if demo is None:
            demo = Usuario(
                nome="Camila Ferreira",
                email="colaborador@jrca.com",
                senha_hash=user_pass,
                role=UserRole.COLABORADOR,
                unidade_id=nissan.id,
                gestor_id=gestor.id,
                cargo="Consultora de Vendas",
                departamento="Comercial",
                turno="Comercial",
                ramal="4521",
                data_admissao=date(2024, 2, 12),
                data_nascimento=date(1995, 7, 14),
                conquistas=[
                    {
                        "id": "ach-1",
                        "title": "Vendedora do Mês",
                        "date": "Nov 2026",
                        "description": "Recorde de vendas da loja no mês.",
                        "kind": "reconhecimento",
                    }
                ],
            )
            db.add(demo)
            db.flush()

        # usuários extras para o diretório
        extras = [
            ("Paula Souza", "paula@jrca.com", UserRole.COLABORADOR, matriz.id, "Analista de RH", "Gente e Cultura"),
            ("Diego Lima", "diego@jrca.com", UserRole.COLABORADOR, nissan.id, "Encarregado de Oficina", "Pós-Venda e Oficina"),
            ("Fernanda Costa", "fernanda@jrca.com", UserRole.GESTOR, unidades["BYD JRCA Mangabeiras — Maceió"].id, "Gerente de Loja", "Operações e Lojas"),
            ("João Pedro Alves", "joao@jrca.com", UserRole.COLABORADOR, unidades["Ford JRCA — Parnamirim"].id, "Vendedor", "Comercial"),
        ]
        for nome, email, role, uid, cargo, depto in extras:
            if get_user(email) is None:
                db.add(
                    Usuario(
                        nome=nome, email=email, senha_hash=user_pass, role=role,
                        unidade_id=uid, cargo=cargo, departamento=depto,
                        data_admissao=date(2021, 1, 10),
                    )
                )

        # ---------- Colaboradores gerados (~600 no total, dataset de apresentação) ----------
        total_usuarios = db.scalar(select(func.count()).select_from(Usuario)) or 0
        if total_usuarios < 600:
            manager_ids = db.scalars(
                select(Usuario.id).where(Usuario.role.in_([UserRole.GESTOR, UserRole.ADMINISTRADOR]))
            ).all()
            if not manager_ids:
                manager_ids = [admin.id]
            gerados = _generate_employees(unidades, list(manager_ids), user_pass, total_usuarios)
            # ignora e-mails que porventura já existam
            existentes = set(db.scalars(select(Usuario.email)).all())
            novos = [u for u in gerados if u.email not in existentes]
            db.add_all(novos)
            db.flush()

        # normaliza departamentos de registros antigos para a taxonomia atual
        for antigo, novo in LEGACY_DEPT.items():
            db.query(Usuario).filter(Usuario.departamento == antigo).update(
                {"departamento": novo}, synchronize_session=False
            )

        # ---------- Portal config ----------
        if db.get(PortalConfig, 1) is None:
            db.add(
                PortalConfig(
                    id=1,
                    nome_empresa="Grupo JRCA",
                    nome_portal="Intranet JRCA",
                    cor_destaque="#1e3a8a",
                    exigir_aprovacao_posts=True,
                    permitir_posts_sociais=True,
                    unidades=[u.nome for u in unidades.values()],
                    departamentos=DEPARTAMENTOS,
                    categorias=CATEGORIAS_POST,
                )
            )

        if db.scalar(select(WidgetHomepage).limit(1)) is None:
            widgets = [
                ("banner", "Banner principal", "full", 1),
                ("comunicados", "Comunicados", "main", 2),
                ("feed_social", "Feed social", "main", 3),
                ("aniversariantes", "Aniversariantes", "side", 4),
                ("tempo_empresa", "Tempo de empresa", "side", 5),
                ("novos_colaboradores", "Novos colaboradores", "side", 6),
                ("eventos", "Próximos eventos", "main", 7),
                ("campanhas", "Campanhas", "main", 8),
                ("sistemas", "Sistemas", "side", 9),
                ("avisos_gestor", "Avisos do gestor", "main", 10),
            ]
            for wid, titulo, coluna, ordem in widgets:
                db.add(WidgetHomepage(widget_id=wid, titulo=titulo, coluna=coluna, ordem=ordem))

        # ---------- Publicações de exemplo ----------
        if db.scalar(select(Publicacao).limit(1)) is None:
            agora = datetime.now(timezone.utc)
            pubs = [
                Publicacao(
                    titulo="Bem-vindo ao novo portal JRCA Hub",
                    subtitulo="Central de comunicação do Grupo JRCA",
                    conteudo="Olá, time JRCA! Este é o novo hub de comunicação interna...",
                    kind=PublicationKind.MURAL,
                    categoria="Comunicado Institucional",
                    autor_id=admin.id,
                    status=PublicationStatus.PUBLICADO,
                    prioridade=PublicationPriority.ALTA,
                    destaque=True,
                    publicado_em=agora,
                    exige_confirmacao_leitura=True,
                    tags=["portal", "lancamento"],
                    audiencia={"scope": "all"},
                ),
                Publicacao(
                    titulo="Campanha de Vacinação 2026",
                    conteudo="Vacinas da gripe disponíveis em todas as unidades.",
                    kind=PublicationKind.MURAL,
                    categoria="Campanha Interna",
                    autor_id=dp.id,
                    status=PublicationStatus.PUBLICADO,
                    publicado_em=agora,
                    audiencia={"scope": "all"},
                ),
                Publicacao(
                    titulo="Recorde de vendas na Nissan Maceió",
                    conteudo="Parabéns ao time pela marca histórica!",
                    kind=PublicationKind.SOCIAL,
                    categoria="Destaque da Semana",
                    tipo_social="reconhecimento",
                    autor_id=gestor.id,
                    reconhecido_id=demo.id,
                    status=PublicationStatus.PUBLICADO,
                    publicado_em=agora,
                    audiencia={"scope": "all"},
                ),
            ]
            db.add_all(pubs)

        # ---------- Documentos ----------
        if db.scalar(select(Documento).limit(1)) is None:
            doc = Documento(
                titulo="Manual do Colaborador JRCA",
                categoria="Manual do Colaborador",
                descricao="Normas, benefícios e conduta esperada de todos os colaboradores.",
                formato="PDF",
                tamanho="2,4 MB",
                obrigatorio=True,
                exige_confirmacao_leitura=True,
                versao_atual="3.2",
                audiencia={"scope": "all"},
            )
            db.add(doc)
            db.flush()
            db.add(
                DocumentoVersao(
                    documento_id=doc.id, versao="3.2",
                    resumo="Inclusão da política de home office híbrido.", autor_id=admin.id,
                )
            )
            db.add(
                Documento(
                    titulo="Código de Ética e Conduta",
                    categoria="Código de Ética",
                    descricao="Princípios éticos que regem as relações do Grupo JRCA.",
                    formato="PDF",
                    tamanho="1,1 MB",
                    obrigatorio=True,
                    versao_atual="2.0",
                    audiencia={"scope": "all"},
                )
            )

        # ---------- Feriados e pontos facultativos ----------
        # (titulo, data, escopo, estados, cidades, modo, horario_especial, observacao_dp)
        if db.scalar(select(FeriadoOperacao).limit(1)) is None:
            FERIAS = [
                ("Nossa Senhora da Conceição", date(2026, 12, 8), HolidayScope.MUNICIPAL, ["AL"], ["Maceió"], OperationMode.FECHADO, None, "Feriado municipal em Maceió (AL). Lojas de Arapiraca e demais estados operam normalmente."),
                ("Nossa Senhora da Conceição (AM)", date(2026, 12, 8), HolidayScope.ESTADUAL, ["AM"], ["Manaus"], OperationMode.FECHADO, None, "Feriado estadual no Amazonas — unidade Bajaj JRCA Manaus fechada."),
                ("Dia de Santa Luzia", date(2026, 12, 13), HolidayScope.MUNICIPAL, ["RN"], ["Mossoró"], OperationMode.FECHADO, None, "Padroeira de Mossoró (RN). Unidade Ford JRCA Mossoró fechada."),
                ("Emancipação Política de Parnamirim", date(2026, 12, 17), HolidayScope.MUNICIPAL, ["RN"], ["Parnamirim"], OperationMode.HORARIO_ESPECIAL, "09:00 às 13:00", "Feriado municipal em Parnamirim (RN). Plantão reduzido de showroom acordado com a liderança."),
                ("Natal", date(2026, 12, 25), HolidayScope.NACIONAL, [], [], OperationMode.FECHADO, None, "Feriado nacional. Todas as lojas, oficinas e áreas administrativas fechadas."),
                ("Confraternização Universal", date(2027, 1, 1), HolidayScope.NACIONAL, [], [], OperationMode.FECHADO, None, "Feriado nacional. Retorno normal das operações em 02/01 (Matriz em 04/01)."),
                ("Nossa Senhora do Bom Conselho", date(2027, 2, 2), HolidayScope.MUNICIPAL, ["AL"], ["Arapiraca"], OperationMode.FECHADO, None, "Padroeira de Arapiraca (AL). Aplicável às unidades Nissan, Mitsubishi, Bajaj e Seminovos Arapiraca."),
                ("Data Magna de Pernambuco", date(2027, 3, 6), HolidayScope.ESTADUAL, ["PE"], [], OperationMode.FECHADO, None, "Feriado estadual em PE — unidade Bajaj JRCA Petrolina fechada."),
                ("Sexta-feira da Paixão", date(2027, 3, 26), HolidayScope.NACIONAL, [], [], OperationMode.FECHADO, None, "Todas as unidades e oficinas fechadas."),
                ("Tiradentes", date(2027, 4, 21), HolidayScope.NACIONAL, [], [], OperationMode.FECHADO, None, None),
                ("Dia Mundial do Trabalho", date(2027, 5, 1), HolidayScope.NACIONAL, [], [], OperationMode.FECHADO, None, None),
                ("Corpus Christi", date(2027, 5, 27), HolidayScope.MUNICIPAL, ["AL", "PB"], ["Maceió", "Arapiraca", "Campina Grande"], OperationMode.FECHADO, None, "Feriado municipal em Maceió, Arapiraca e Campina Grande."),
                ("São João", date(2027, 6, 24), HolidayScope.ESTADUAL, ["AL", "PB"], [], OperationMode.FECHADO, None, "Feriado estadual em Alagoas e municipal em João Pessoa e Campina Grande (PB)."),
                ("São Pedro", date(2027, 6, 29), HolidayScope.ESTADUAL, ["AL"], [], OperationMode.HORARIO_ESPECIAL, "09:00 às 13:00", "Feriado estadual em AL. Horário especial de plantão comercial conforme acordo coletivo."),
                ("Fundação do Estado da Paraíba", date(2027, 8, 5), HolidayScope.ESTADUAL, ["PB"], [], OperationMode.FECHADO, None, "Data Magna da PB — unidades em Campina Grande e João Pessoa fechadas."),
                ("Nossa Senhora dos Prazeres", date(2027, 8, 27), HolidayScope.MUNICIPAL, ["AL"], ["Maceió"], OperationMode.FECHADO, None, "Padroeira de Maceió (AL). Matriz e concessionárias da capital fechadas."),
                ("Elevação do Amazonas à Província", date(2027, 9, 5), HolidayScope.ESTADUAL, ["AM"], ["Manaus"], OperationMode.FECHADO, None, "Feriado estadual no Amazonas."),
                ("Independência do Brasil", date(2027, 9, 7), HolidayScope.NACIONAL, [], [], OperationMode.FECHADO, None, None),
                ("Emancipação Política de Alagoas", date(2027, 9, 16), HolidayScope.ESTADUAL, ["AL"], [], OperationMode.FECHADO, None, "Feriado estadual em todo Alagoas (Maceió e Arapiraca)."),
                ("Emancipação Política de Petrolina", date(2027, 9, 21), HolidayScope.MUNICIPAL, ["PE"], ["Petrolina"], OperationMode.FECHADO, None, "Aniversário de Petrolina (PE) — Bajaj JRCA Petrolina fechada."),
                ("Libertação dos Escravizados (Mossoró)", date(2027, 9, 30), HolidayScope.MUNICIPAL, ["RN"], ["Mossoró"], OperationMode.FECHADO, None, "Feriado municipal em Mossoró (RN) — Ford JRCA Mossoró fechada."),
                ("Mártires de Cunhaú e Uruaçu", date(2027, 10, 3), HolidayScope.ESTADUAL, ["RN"], [], OperationMode.FECHADO, None, "Data Magna do RN — unidades Ford JRCA Parnamirim e Mossoró fechadas."),
                ("Emancipação Política de Campina Grande", date(2027, 10, 11), HolidayScope.MUNICIPAL, ["PB"], ["Campina Grande"], OperationMode.FECHADO, None, "Unidades Mitsubishi e Seminovos Campina Grande fechadas."),
                ("Nossa Senhora Aparecida", date(2027, 10, 12), HolidayScope.NACIONAL, [], [], OperationMode.FECHADO, None, None),
                ("Aniversário de Manaus", date(2027, 10, 24), HolidayScope.MUNICIPAL, ["AM"], ["Manaus"], OperationMode.FECHADO, None, None),
                ("Emancipação Política de Arapiraca", date(2027, 10, 30), HolidayScope.MUNICIPAL, ["AL"], ["Arapiraca"], OperationMode.FECHADO, None, None),
                ("Finados", date(2027, 11, 2), HolidayScope.NACIONAL, [], [], OperationMode.FECHADO, None, None),
                ("Proclamação da República", date(2027, 11, 15), HolidayScope.NACIONAL, [], [], OperationMode.FECHADO, None, None),
                ("Dia da Consciência Negra", date(2027, 11, 20), HolidayScope.NACIONAL, [], [], OperationMode.FECHADO, None, None),
                ("Dia Estadual do Evangélico (AL)", date(2027, 11, 30), HolidayScope.ESTADUAL, ["AL"], [], OperationMode.NORMAL, None, "Expediente normal nas lojas e Matriz de AL com liberação mediante escala, conforme acordo do DP."),
                ("Natal", date(2027, 12, 25), HolidayScope.NACIONAL, [], [], OperationMode.FECHADO, None, None),
            ]
            for titulo, dt, escopo, estados, cidades, modo, horario, obs in FERIAS:
                db.add(FeriadoOperacao(
                    titulo=titulo, data=dt, escopo=escopo, estados=estados, cidades=cidades,
                    modo_operacao=modo, horario_especial=horario, observacao_dp=obs, publicado_dp=True,
                ))

        # ---------- Eventos corporativos, salas e reservas ----------
        if db.scalar(select(EventoCorporativo).limit(1)) is None:
            seminovos_ara = unidades.get("JRCA Seminovos — Arapiraca")
            byd_mangabeiras = unidades.get("BYD JRCA Mangabeiras — Maceió")

            EVENTOS = [
                ("Café de Boas-Vindas — Turma de Dezembro", EventCategory.EVENTO_INTERNO, date(2026, 12, 23), time(9, 30), time(11, 0), "Lounge Principal · 2º andar", matriz, dp, "Encontro presencial e transmissão rápida para apresentar os novos colaboradores chegados em dezembro aos gestores.", "Matriz e Novos Colaboradores"),
                ("Reunião Geral de Fechamento 2026", EventCategory.REUNIAO, date(2026, 12, 28), time(14, 0), time(15, 30), "Auditório Central + Transmissão Ao Vivo", matriz, admin, "Apresentação dos resultados finais do ano e agradecimentos da Diretoria Executiva a todas as unidades.", "Toda a empresa"),
                ("Treinamento: Atendimento Consultivo e Omnichannel", EventCategory.TREINAMENTO, date(2026, 12, 16), time(10, 0), time(12, 0), "Sala de Treinamento Nissan + Link Teams", nissan, admin, "Capacitação prática para consultores de vendas e supervisores de loja sobre jornada digital e pós-venda.", "Operações e Lojas"),
                ("Campanha de Doação — Entrega de Cestas Natalinas", EventCategory.CAMPANHA, date(2026, 12, 22), time(16, 0), time(17, 30), "Showroom Principal Mangabeiras", byd_mangabeiras or matriz, gestor, "Encerramento da campanha solidária de fim de ano com entrega dos itens arrecadados pelas equipes.", "BYD JRCA Mangabeiras"),
                ("Confraternização de Fim de Ano — Celebração JRCA", EventCategory.DATA_COMEMORATIVA, date(2026, 12, 19), time(18, 30), time(22, 30), "Espaço Pajuçara Eventos", matriz, dp, "Noite especial para comemorar os resultados de 2026 e homenagear os colaboradores com 5 e 10 anos de casa.", "Toda a empresa"),
                ("Workshop de Planejamento Orçamentário 2027", EventCategory.REUNIAO, date(2026, 12, 30), time(9, 0), time(11, 30), "Sala Pajuçara 01", matriz, admin, "Alinhamento de metas por centro de custo com gestores regionais e controladoria.", "Gestores e Diretoria"),
                ("Convenção JRCA 2027", EventCategory.EVENTO_INTERNO, date(2027, 3, 15), time(8, 0), time(18, 0), "Centro de Convenções Maceió", matriz, admin, "Encontro anual de todos os colaboradores do grupo.", "Todas as unidades"),
            ]
            eventos_criados = []
            for titulo, cat, dt, hi, hf, local, unid, org, desc, aud in EVENTOS:
                ev = EventoCorporativo(
                    titulo=titulo, categoria=cat, data=dt, hora_inicio=hi, hora_fim=hf,
                    local=local, unidade_id=unid.id if unid else None,
                    organizador_id=org.id if org else None,
                    descricao=desc, audiencia_label=aud,
                )
                db.add(ev)
                db.flush()
                eventos_criados.append(ev)

            # confirmações de presença do usuário demo (espelha o protótipo)
            for ev in (eventos_criados[0], eventos_criados[1], eventos_criados[4]):
                db.add(ParticipacaoEvento(evento_id=ev.id, usuario_id=demo.id, confirmado=True))

            salas = [
                SalaReuniao(nome="Auditório Central", unidade_id=matriz.id, capacidade=120, recursos=["Projetor 4K", "Transmissão Ao Vivo", "Microfones"]),
                SalaReuniao(nome="Sala Pajuçara 01", unidade_id=matriz.id, capacidade=12, recursos=["TV 75\"", "Videoconferência", "Quadro Branco"]),
                SalaReuniao(nome="Sala de Treinamento Nissan", unidade_id=nissan.id, capacidade=28, recursos=["Projetor", "Mesas Modulares", "Som"]),
                SalaReuniao(nome="Sala Estratégia Arapiraca", unidade_id=seminovos_ara.id if seminovos_ara else matriz.id, capacidade=16, recursos=["TV 65\"", "Videoconferência"]),
            ]
            for s in salas:
                db.add(s)
            db.flush()

            if len(salas) >= 3:
                db.add_all([
                    ReservaSala(sala_id=salas[0].id, data=date(2026, 12, 28), hora_inicio=time(14, 0), hora_fim=time(15, 30), titulo="Reunião Geral de Fechamento 2026", solicitante_id=gestor.id, status="confirmada"),
                    ReservaSala(sala_id=salas[1].id, data=date(2026, 12, 23), hora_inicio=time(15, 0), hora_fim=time(16, 0), titulo="Alinhamento Editorial Q1", solicitante_id=admin.id, status="confirmada"),
                    ReservaSala(sala_id=salas[2].id, data=date(2026, 12, 24), hora_inicio=time(9, 0), hora_fim=time(10, 30), titulo="Briefing de Turno Natal", solicitante_id=demo.id, status="pendente"),
                ])

        # ---------- Campanhas e sistemas ----------
        if db.scalar(select(Campanha).limit(1)) is None:
            camp = Campanha(
                tipo="enquete",
                titulo="Melhor unidade do trimestre",
                descricao="Vote na unidade que mais se destacou em atendimento e resultados.",
                inicio=date(2026, 12, 1),
                fim=date(2026, 12, 31),
                status="ativa",
                audiencia_label="Todos os colaboradores",
                premio="Day off extra para a unidade vencedora",
            )
            db.add(camp)
            db.flush()
            for i, rotulo in enumerate(["Nissan Maceió", "BYD Mangabeiras", "Ford Parnamirim", "Mitsubishi Campina Grande"]):
                db.add(CampanhaOpcao(campanha_id=camp.id, rotulo=rotulo, ordem=i))

        if db.scalar(select(SistemaCorporativo).limit(1)) is None:
            sistemas = [
                ("Portal RH", "Férias, holerites e documentos pessoais", "Pessoas e RH", "https://rh.jrca.com", "users"),
                ("CRM Vendas", "Pipeline comercial e metas das lojas", "Comercial", "https://crm.jrca.com", "briefcase"),
                ("Central de Serviços", "Chamados de TI e facilities", "Suporte", "https://servicos.jrca.com", "headphones"),
                ("BI Dashboard", "Painéis executivos de vendas", "Gestão e Dados", "https://bi.jrca.com", "bar-chart"),
                ("Universidade JRCA", "Treinamentos e trilhas de desenvolvimento", "Pessoas e RH", "https://universidade.jrca.com", "graduation-cap"),
            ]
            for i, (nome, desc, cat, url, icone) in enumerate(sistemas):
                db.add(SistemaCorporativo(nome=nome, descricao=desc, categoria=cat, url=url, icone=icone, ordem=i))

        # ---------- Banner ----------
        if db.scalar(select(Banner).limit(1)) is None:
            db.add(Banner(
                titulo="Convenção JRCA 2027",
                descricao="Inscrições abertas para o maior evento do grupo.",
                imagem_url="/src/assets/images/banner_convention_2027_1797939705717.jpg",
                rotulo_link="Saiba mais",
                pagina_alvo="eventos",
                ativo=True,
                ordem=1,
            ))

        # ---------- Holerites ----------
        if db.scalar(select(Holerite).limit(1)) is None:
            holerites = [
                (demo, "2025-10", Decimal("3842.17"), datetime(2025, 11, 5, 9, 0, tzinfo=timezone.utc)),
                (demo, "2025-11", Decimal("3918.42"), datetime(2025, 12, 5, 9, 0, tzinfo=timezone.utc)),
                (demo, "2025-12", Decimal("4120.05"), datetime(2026, 1, 6, 9, 0, tzinfo=timezone.utc)),
                (gestor, "2025-12", Decimal("7650.80"), datetime(2026, 1, 6, 9, 0, tzinfo=timezone.utc)),
            ]
            for usuario, comp, valor, emitido in holerites:
                db.add(
                    Holerite(
                        usuario_id=usuario.id,
                        competencia=comp,
                        valor_liquido=valor,
                        arquivo_url=f"/holerites/{comp.replace('-', '_')}.pdf",
                        emitido_em=emitido,
                    )
                )

        # ---------- Notificações ----------
        if db.scalar(select(Notificacao).limit(1)) is None:
            agora_n = datetime.now(timezone.utc)
            notificacoes = [
                (demo, "Novo comunicado institucional", "O portal JRCA Hub foi atualizado com novidades da diretoria.", "mural", agora_n),
                (demo, "Holerite de dezembro disponível", "Seu contracheque já está disponível para conferência.", "perfil", agora_n),
                (gestor, "Reserva pendente de aprovação", "Uma sala de reunião aguarda sua aprovação.", "agenda", agora_n),
                (admin, "Campanha ativa: Melhor unidade", "A votação da campanha está aberta para todos os colaboradores.", "campanhas", agora_n),
            ]
            for usuario, titulo, subtitulo, pagina, criado in notificacoes:
                db.add(
                    Notificacao(
                        usuario_id=usuario.id,
                        titulo=titulo,
                        subtitulo=subtitulo,
                        pagina_alvo=pagina,
                        criado_em=criado,
                    )
                )

        # ---------- Conversa de exemplo ----------
        if db.scalar(select(Conversa).limit(1)) is None:
            conversa = Conversa(
                participante_a_id=min(admin.id, demo.id),
                participante_b_id=max(admin.id, demo.id),
            )
            db.add(conversa)
            db.flush()
            db.add_all(
                [
                    Mensagem(
                        conversa_id=conversa.id,
                        remetente_id=admin.id,
                        texto="Oi Camila! Vi seu destaque no feed social — parabéns pelo recorde.",
                        lida=True,
                    ),
                    Mensagem(
                        conversa_id=conversa.id,
                        remetente_id=demo.id,
                        texto="Obrigado, Ricardo! Time da Nissan arrebentou esse mês.",
                        lida=False,
                    ),
                ]
            )

        # ---------- Tópicos do feed social ----------
        if db.scalar(select(FeedTopic).limit(1)) is None:
            topicos = [
                ("Carnaval JRCA 2027", "#CarnavalJRCA2027", "Concurso de melhor fantasia! Poste sua foto usando a hashtag — a fantasia mais curtida vence.", "red"),
                ("Reconhecimento", "#OrgulhoJRCA", "Elogie colegas e times que fizeram a diferença no atendimento ou na operação.", "blue"),
                ("Boas-vindas", "#QuemChegou", "Receba os novos talentos que estão chegando às nossas 22 unidades.", "emerald"),
                ("Conquistas e Metas", "#MetaBatida", "Celebre recordes de entrega, certificações, NPS e resultados das equipes.", "amber"),
                ("Bastidores e Cultura", "#DiaADiaJRCA", "Mostre o dia a dia das oficinas, showrooms, treinamentos e ações sociais.", "slate"),
            ]
            for label, hashtag, desc, cor in topicos:
                db.add(FeedTopic(label=label, hashtag=hashtag, descricao=desc, cor=cor, ativo=True, criado_por_dp=True))
            db.flush()

        topico_carnaval = db.scalar(select(FeedTopic).where(FeedTopic.hashtag == "#CarnavalJRCA2027"))

        # ---------- Concurso de Carnaval: campos de concurso na campanha ----------
        for camp in db.scalars(select(Campanha).where(Campanha.titulo.ilike("%carnaval%"))).all():
            if not camp.contest_hashtag:
                camp.contest_hashtag = "#CarnavalJRCA2027"
                camp.ranking_criteria = "curtidas"
                camp.require_photo = True
                camp.max_entries_per_user = 1
                camp.imagem_url = "/src/assets/images/carnaval_banner_jrca_1798025132552.jpg"

        # ---------- Posts do concurso (fotos com hashtag) ----------
        if (
            topico_carnaval is not None
            and db.scalar(select(Publicacao).where(Publicacao.tipo_social == "concurso").limit(1)) is None
        ):
            autores = list(
                db.scalars(
                    select(Usuario)
                    .where(Usuario.role == UserRole.COLABORADOR, Usuario.ativo.is_(True))
                    .order_by(Usuario.created_at)
                    .limit(6)
                ).all()
            )
            if len(autores) >= 4:
                agora_p = datetime.now(timezone.utc)
                posts_concurso = [
                    (
                        autores[0], "Fantasia Piloto — Nissan Maceió",
                        "Entrando oficialmente na disputa do #CarnavalJRCA2027! Diretamente do showroom da Nissan Maceió com o macacão de piloto retrô. Bora curtir pra trazer o troféu pra nossa loja!",
                        "/src/assets/images/carnaval_fantasia_piloto_1798025133512.jpg", 184,
                        [(autores[1], "Arrasou demais! Já tem meu voto no #CarnavalJRCA2027!"), (autores[2], "Equipe Nissan representando muito bem o espírito JRCA!")],
                    ),
                    (
                        autores[1], "Bloco VW Maceió no Carnaval JRCA",
                        "O Bloco VW Maceió também entrou no #CarnavalJRCA2027! Azul, vermelho e branco com muito confete e alegria no pátio. Marque quem ainda não postou a fantasia!",
                        "/src/assets/images/carnaval_fantasia_bloco_1798025133246.jpg", 162,
                        [(autores[3], "Já estou preparando a minha fantasia pra postar amanhã haha!")],
                    ),
                    (
                        autores[2], "Rock Anos 80 — Seminovos Arapiraca",
                        "Rock n Roll anos 80 marcando presença no #CarnavalJRCA2027 aqui na JRCA Seminovos Arapiraca! Será que a guitarra inflável garante o prêmio de melhor fantasia?",
                        "/src/assets/images/carnaval_fantasia_rock_1798025136420.jpg", 141,
                        [(autores[0], "A energia tá contagiante! Contem com meu voto."), (gestor, "Muito bom ver a galera animada assim!")],
                    ),
                    (
                        demo, "Entrega de veículo com clima de Carnaval",
                        "Nossa última entrega da semana já veio com clima de #CarnavalJRCA2027! Cliente novo saindo da concessionária feliz da vida. Bora participar do concurso!",
                        "/src/assets/images/entrega_veiculo_jrca_1798025133848.jpg", 98,
                        [(autores[4], "Parabéns pela entrega! Já curti sua foto.")],
                    ),
                    (
                        autores[3], "Confraternização de fim de ano JRCA",
                        "Registro da nossa confraternização de fim de ano! Que 2027 venha com ainda mais conquistas para o Grupo JRCA. E quem disse que festa não combina com #CarnavalJRCA2027?",
                        "/src/assets/images/jrca_celebration_template_1798028254541.jpg", 87,
                        [],
                    ),
                ]
                for autor, titulo, conteudo, img, curtidas, comentarios in posts_concurso:
                    pub = Publicacao(
                        titulo=titulo,
                        conteudo=conteudo,
                        kind=PublicationKind.SOCIAL,
                        categoria="Campanha Interna",
                        tipo_social="concurso",
                        topico_id=topico_carnaval.id,
                        autor_id=autor.id,
                        status=PublicationStatus.PUBLICADO,
                        publicado_em=agora_p,
                        imagem_capa=img,
                        tags=["#CarnavalJRCA2027", "MelhorFantasia"],
                        audiencia={"scope": "all"},
                        curtidas=curtidas,
                        compartilhamentos=max(1, curtidas // 7),
                        visualizacoes=curtidas * 3,
                    )
                    db.add(pub)
                    db.flush()
                    for comentador, texto in comentarios:
                        db.add(Comentario(publicacao_id=pub.id, autor_id=comentador.id, texto=texto))

        # ---------- Trilha de auditoria (dataset de apresentação) ----------
        if db.scalar(select(AuditoriaLog).limit(1)) is None:
            base = datetime.now(timezone.utc)
            entries = [
                (admin, "criar", "publicacoes", "Bem-vindo ao novo portal JRCA Hub", "Publicação institucional criada e publicada no mural.", 0),
                (dp, "criar", "documentos", "Manual do Colaborador v2.1", "Nova versão do manual publicada com confirmação de leitura obrigatória.", 1),
                (gestor, "aprovar", "salas", "Reserva: Briefing de Turno Natal", "Reserva de sala aprovada para 24/12 às 09h.", 2),
                (admin, "editar", "banners", "Banner Convenção JRCA 2027", "Imagem desktop atualizada e link de destino ajustado.", 3),
                (dp, "publicar", "feriados", "Feriados 2027 — lote municipal", "Importação CSV com 12 feriados municipais revisada e publicada.", 4),
                (admin, "configuracao", "configuracoes", "Cor de destaque do portal", "Cor principal alterada para azul institucional.", 5),
                (gestor, "criar", "eventos", "Alinhamento Editorial Q1", "Evento interno cadastrado para 23/12 na Sala Pajuçara 01.", 6),
                (dp, "editar", "campanhas", "Melhor unidade do trimestre", "Período da votação estendido até 31/12.", 7),
                (admin, "aprovar", "aprovacoes", "Banner: Campanha de Vacinação", "Solicitação de publicação aprovada e banner exibido no portal.", 8),
                (dp, "criar", "holerites", "Holerites competência 11/2026", "Contracheques emitidos para 584 colaboradores.", 9),
                (gestor, "rejeitar", "aprovacoes", "Post social: pauta sensível", "Publicação rejeitada por conter valores salariais.", 10),
                (admin, "editar", "personalizacao", "Ordem dos widgets", "Feed social movido para o topo da coluna principal.", 11),
                (dp, "criar", "topicos", "#CarnavalJRCA2027", "Tópico do concurso de fantasia criado no feed social.", 12),
                (admin, "status", "campanhas", "Concurso de Carnaval JRCA", "Concurso ativado com hashtag #CarnavalJRCA2027.", 13),
                (gestor, "editar", "colaboradores", "Camila Ferreira", "Fim do período de experiência atualizado para 03/2027.", 14),
                (dp, "excluir", "documentos", "Política de Day Off (versão antiga)", "Documento obsoleto removido do portal.", 15),
                (admin, "criar", "sistemas", "Universidade JRCA", "Novo atalho SSO adicionado à central de sistemas.", 16),
                (dp, "editar", "feriados", "Corpus Christi 2027", "Situação alterada para confirmado após decreto municipal.", 17),
            ]
            for ator, acao, modulo, alvo, resumo, horas in entries:
                db.add(
                    AuditoriaLog(
                        criado_em=base - timedelta(hours=horas),
                        ator_id=ator.id,
                        ator_nome=ator.nome,
                        ator_role=ator.role.value,
                        acao=acao,
                        modulo=modulo,
                        alvo=alvo,
                        resumo=resumo,
                    )
                )

        db.commit()
        print("Seed concluído com sucesso.")
        print(f"  Unidades: {len(unidades)}")
        print("  Login admin: admin@jrca.com /", settings.seed_admin_password)
        print("  Login DP:    dp@jrca.com /", settings.seed_user_password)
        print("  Login gestor: gestor@nissan-jrca.com /", settings.seed_user_password)
        print("  Login demo:  colaborador@jrca.com /", settings.seed_user_password)
    finally:
        db.close()


if __name__ == "__main__":
    seed()
