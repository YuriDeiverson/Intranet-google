from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "JRCA Hub API"
    api_prefix: str = "/api/v1"

    database_url: str = "postgresql+psycopg://jrca:jrca@localhost:5432/jrca_hub"
    redis_url: str = "redis://localhost:6379/0"

    jwt_secret: str = "troque-esta-chave-em-producao"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 480

    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    seed_admin_password: str = "admin123"
    seed_user_password: str = "colaborador123"

    upload_dir: str = "uploads"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
