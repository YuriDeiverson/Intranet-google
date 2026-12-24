import uuid
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routers import (
    agenda,
    analytics,
    auditoria,
    auth,
    banners,
    campanhas,
    documentos,
    feed_topics,
    feriados,
    holerites,
    mensagens,
    portal,
    publicacoes,
    relatorios,
    sistemas,
    unidades,
    uploads,
    usuarios,
)
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(title=settings.app_name, version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API = settings.api_prefix
for r in (
    auth.router,
    unidades.router,
    usuarios.router,
    publicacoes.router,
    documentos.router,
    holerites.router,
    feriados.router,
    agenda.router,
    campanhas.router,
    sistemas.router,
    banners.router,
    portal.router,
    relatorios.router,
    mensagens.router,
    analytics.router,
    uploads.router,
    feed_topics.router,
    auditoria.router,
):
    app.include_router(r, prefix=API)


upload_dir = Path(settings.upload_dir)
upload_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(upload_dir)), name="uploads")


@app.get("/health")
def health():
    return {"status": "ok", "app": settings.app_name}
