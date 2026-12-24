# JRCA Hub — Monorepo

Intranet corporativa do Grupo JRCA. Protótipo frontend migrado para arquitetura
de produção: **React 19 + TypeScript + Tailwind v4 + Vite** (frontend) consumindo
**FastAPI + SQLAlchemy + PostgreSQL + Redis** (backend).

```
Intranet/
├── frontend/          # SPA React (portal colaborador, gestor e admin DP)
├── backend/           # API FastAPI
│   ├── app/
│   │   ├── api/routers/   # endpoints REST
│   │   ├── core/          # config, segurança JWT, deps RBAC
│   │   ├── db/            # engine/session SQLAlchemy
│   │   ├── models/        # modelos ORM
│   │   ├── schemas/       # contratos Pydantic
│   │   └── services/      # cache Redis, serialização
│   ├── alembic/           # migrações
│   └── scripts/seed.py    # seed inicial (22 unidades + usuários demo)
├── docker-compose.yml # db + redis + api + web
└── README.md
```

## Subindo o ambiente (Docker)

```bash
docker compose up -d --build
```

- Frontend: http://localhost:3000
- API: http://localhost:8000 (docs em `/docs`)
- PostgreSQL: localhost:5432 (`jrca`/`jrca`, db `jrca_hub`)
- Redis: localhost:6379

O serviço `api` roda `alembic upgrade head` + `scripts/seed` automaticamente na subida.

## Desenvolvimento local (sem Docker para o frontend)

```bash
# 1. Infra (db + redis + api)
docker compose up -d db redis api

# 2. Frontend
cd frontend
npm install
npm run dev          # http://localhost:3000 (proxy /api -> :8000)
```

### Backend local (sem Docker)

```bash
cd backend
python -m venv .venv && .venv\Scripts\activate   # Windows
pip install -r requirements.txt
cp .env.example .env                             # ajuste DATABASE_URL/REDIS_URL
alembic upgrade head
python -m scripts.seed
uvicorn app.main:app --reload --port 8000
```

## Usuários de demonstração (seed)

| Perfil      | E-mail                      | Senha              |
|-------------|-----------------------------|--------------------|
| Admin       | admin@jrca.com              | `admin123`         |
| Analista DP | dp@jrca.com                 | `colaborador123`   |
| Gestor      | gestor@nissan-jrca.com      | `colaborador123`   |
| Colaborador | colaborador@jrca.com        | `colaborador123`   |

Senhas configuráveis via `SEED_ADMIN_PASSWORD` / `SEED_USER_PASSWORD`.

## Papéis (RBAC)

- `colaborador` — portal, próprios holerites/mensagens, confirma leituras.
- `gestor` — + equipe/unidade, aprova reservas, publica posts.
- `analista_dp` — + documentos, holerites, feriados, publicações oficiais.
- `administrador` — acesso total.

## Notas

- O frontend ainda opera com os contextos em memória (mock) — o cliente API em
  `frontend/src/api/` está pronto para a Fase 4 de integração.
- Cache de relatórios e blacklist de tokens no Redis degradam com graça se o
  Redis estiver fora.
- Celery para filas fica como evolução futura (não incluído nesta fase).
