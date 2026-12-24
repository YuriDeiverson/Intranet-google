import json
import logging
from typing import Any

import redis

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

_client: redis.Redis | None = None
_available: bool | None = None


def get_redis() -> redis.Redis | None:
    """Retorna cliente Redis ou None se indisponível (degradação graciosa)."""
    global _client, _available
    if _available is False:
        return None
    if _client is None:
        try:
            _client = redis.from_url(settings.redis_url, decode_responses=True)
            _client.ping()
            _available = True
        except Exception as exc:  # noqa: BLE001
            logger.warning("Redis indisponível, cache desativado: %s", exc)
            _available = False
            return None
    return _client


def cache_get(key: str) -> Any | None:
    client = get_redis()
    if client is None:
        return None
    try:
        raw = client.get(key)
        return json.loads(raw) if raw else None
    except Exception as exc:  # noqa: BLE001
        logger.warning("cache_get falhou para %s: %s", key, exc)
        return None


def cache_set(key: str, value: Any, ttl_seconds: int = 300) -> None:
    client = get_redis()
    if client is None:
        return
    try:
        client.set(key, json.dumps(value, default=str), ex=ttl_seconds)
    except Exception as exc:  # noqa: BLE001
        logger.warning("cache_set falhou para %s: %s", key, exc)


def cache_delete(key: str) -> None:
    client = get_redis()
    if client is None:
        return
    try:
        client.delete(key)
    except Exception as exc:  # noqa: BLE001
        logger.warning("cache_delete falhou para %s: %s", key, exc)


def cache_delete_pattern(pattern: str) -> int:
    """Remove todas as chaves que casam com o padrão (ex.: 'relatorios:*')."""
    client = get_redis()
    if client is None:
        return 0
    try:
        keys = list(client.scan_iter(match=pattern, count=200))
        if keys:
            client.delete(*keys)
        return len(keys)
    except Exception as exc:  # noqa: BLE001
        logger.warning("cache_delete_pattern falhou para %s: %s", pattern, exc)
        return 0


def token_blacklist_add(jti: str, ttl_seconds: int) -> None:
    client = get_redis()
    if client is None:
        return
    try:
        client.set(f"token:blacklist:{jti}", "1", ex=ttl_seconds)
    except Exception:  # noqa: BLE001
        pass


def token_blacklist_check(jti: str) -> bool:
    client = get_redis()
    if client is None:
        return False
    try:
        return client.exists(f"token:blacklist:{jti}") == 1
    except Exception:  # noqa: BLE001
        return False
