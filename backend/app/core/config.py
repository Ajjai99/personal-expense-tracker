"""Application settings, loaded from environment variables.

Every setting comes from the environment (12-factor), so the same image runs
locally under Docker Compose and in Azure Container Apps, where values are
injected from Key Vault. Locally, a `.env` file in the working directory is
also read.
"""

from functools import lru_cache
from typing import Annotated, Literal

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    environment: Literal["local", "test", "production"] = "local"
    log_level: str = "INFO"

    # --- Database -----------------------------------------------------------
    # Async SQLAlchemy URL, e.g. postgresql+asyncpg://user:pass@host:5432/dbname
    database_url: str
    # Azure Database for PostgreSQL requires TLS; local Docker does not.
    database_ssl: bool = False

    # --- Authentication -----------------------------------------------------
    # HMAC key for signing access tokens. Must be long and random (see .env.example).
    jwt_secret: SecretStr = Field(min_length=32)
    jwt_algorithm: Literal["HS256"] = "HS256"
    jwt_issuer: str = "expense-tracker-api"
    access_token_ttl_minutes: int = Field(default=15, ge=1, le=60)
    refresh_token_ttl_days: int = Field(default=30, ge=1, le=90)

    # --- HTTP ---------------------------------------------------------------
    # Browser origins allowed by CORS (only needed for Expo web; native apps ignore CORS).
    # Comma-separated in the environment, e.g. "http://localhost:8081,https://app.example.com".
    cors_origins: Annotated[list[str], NoDecode] = []

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_origins(cls, value: object) -> object:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value


@lru_cache
def get_settings() -> Settings:
    """Settings are read once per process and then reused."""
    return Settings()  # type: ignore[call-arg]  # values come from the environment
