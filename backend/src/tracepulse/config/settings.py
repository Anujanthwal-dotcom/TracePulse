"""Centralized Pydantic Settings configuration for TracePulse API and workers."""

from functools import lru_cache
from pathlib import Path
from typing import Any, Literal
from urllib.parse import quote_plus, urlsplit, urlunsplit

from pydantic import AliasChoices, Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

AppEnvironment = Literal["development", "staging", "production", "test"]
LogLevel = Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]
LogFormat = Literal["console", "json"]
AIProviderType = Literal["none", "gemini", "openai", "anthropic", "ollama", "custom"]

DEFAULT_GEMINI_LLM_MODEL = "gemini-2.5-flash"

_BACKEND_ROOT = Path(__file__).resolve().parents[3]


def _mask_url_credentials(raw_url: str) -> str:
    parsed = urlsplit(raw_url)
    if not parsed.password:
        return raw_url
    username = parsed.username or ""
    host = parsed.hostname or ""
    port = f":{parsed.port}" if parsed.port else ""
    auth = f"{username}:***@" if username else ":***@"
    return urlunsplit((parsed.scheme, f"{auth}{host}{port}", parsed.path, parsed.query, ""))


class Settings(BaseSettings):
    """Environment-driven settings for TracePulse API, worker, and integrations."""

    model_config = SettingsConfigDict(
        env_file=(_BACKEND_ROOT / ".env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # Application & API
    app_env: AppEnvironment = Field(
        default="development",
        validation_alias=AliasChoices("APP_ENV", "ENVIRONMENT", "DATA_ENGINE_ENV"),
    )
    service_name: str = Field(default="tracepulse-api", validation_alias="SERVICE_NAME")
    api_host: str = Field(default="0.0.0.0", validation_alias="API_HOST")
    api_port: int = Field(
        default=8000,
        ge=1,
        le=65535,
        validation_alias=AliasChoices("API_PORT", "PORT"),
    )
    api_prefix: str = Field(default="/api/v1", validation_alias="API_PREFIX")
    cors_origins_raw: str = Field(
        default="http://localhost:5173",
        validation_alias="CORS_ORIGINS",
    )
    debug: bool = Field(default=False, validation_alias="DEBUG")

    # Logging
    log_level: LogLevel = Field(default="INFO", validation_alias="LOG_LEVEL")
    log_format: LogFormat | None = Field(default=None, validation_alias="LOG_FORMAT")

    # Authentication & JWT
    jwt_access_secret: SecretStr = Field(
        default=SecretStr("dev-only-access-secret-change-in-production-32chars"),
        validation_alias="JWT_ACCESS_SECRET",
    )
    jwt_refresh_secret: SecretStr = Field(
        default=SecretStr("dev-only-refresh-secret-change-in-production-32chars"),
        validation_alias="JWT_REFRESH_SECRET",
    )
    access_token_ttl: str = Field(default="15m", validation_alias="ACCESS_TOKEN_TTL")
    refresh_token_ttl: str = Field(default="7d", validation_alias="REFRESH_TOKEN_TTL")

    # PostgreSQL
    database_url: SecretStr | None = Field(default=None, validation_alias="DATABASE_URL")
    postgres_host: str = Field(default="localhost", validation_alias="POSTGRES_HOST")
    postgres_port: int = Field(default=5432, ge=1, le=65535, validation_alias="POSTGRES_PORT")
    postgres_user: str = Field(default="tracepulse", validation_alias="POSTGRES_USER")
    postgres_password: SecretStr = Field(
        default=SecretStr("change_me_postgres_password"),
        validation_alias="POSTGRES_PASSWORD",
    )
    postgres_db: str = Field(default="tracepulse", validation_alias="POSTGRES_DB")
    db_pool_size: int = Field(default=5, ge=1, le=100, validation_alias="DB_POOL_SIZE")
    db_max_overflow: int = Field(default=10, ge=0, le=100, validation_alias="DB_MAX_OVERFLOW")
    db_pool_timeout: float = Field(default=30.0, gt=0, validation_alias="DB_POOL_TIMEOUT")
    db_echo: bool = Field(default=False, validation_alias="DB_ECHO")

    # Redis & ARQ
    redis_url: SecretStr | None = Field(default=None, validation_alias="REDIS_URL")
    redis_host: str = Field(default="localhost", validation_alias="REDIS_HOST")
    redis_port: int = Field(default=6379, ge=1, le=65535, validation_alias="REDIS_PORT")
    redis_password: SecretStr | None = Field(default=None, validation_alias="REDIS_PASSWORD")
    redis_db: int = Field(default=0, ge=0, le=15, validation_alias="REDIS_DB")
    arq_queue_name: str = Field(default="tracepulse:arq", validation_alias="ARQ_QUEUE_NAME")

    # MinIO / S3-compatible Object Storage
    minio_endpoint: str = Field(
        default="localhost",
        min_length=1,
        validation_alias=AliasChoices("MINIO_ENDPOINT", "S3_ENDPOINT"),
    )
    minio_port: int = Field(
        default=9000,
        ge=1,
        le=65535,
        validation_alias=AliasChoices("MINIO_PORT", "S3_PORT"),
    )
    minio_use_ssl: bool = Field(
        default=False,
        validation_alias=AliasChoices("MINIO_USE_SSL", "S3_USE_SSL"),
    )
    minio_access_key: str = Field(
        default="tracepulse_minio",
        min_length=1,
        validation_alias=AliasChoices("MINIO_ROOT_USER", "S3_ACCESS_KEY", "AWS_ACCESS_KEY_ID"),
    )
    minio_secret_key: SecretStr = Field(
        default=SecretStr("change_me_minio_password"),
        validation_alias=AliasChoices(
            "MINIO_ROOT_PASSWORD",
            "S3_SECRET_KEY",
            "AWS_SECRET_ACCESS_KEY",
        ),
    )
    minio_bucket_raw: str = Field(
        default="tracepulse-raw",
        min_length=1,
        validation_alias=AliasChoices("MINIO_BUCKET_RAW", "S3_BUCKET_RAW"),
    )
    minio_bucket_processed: str = Field(
        default="tracepulse-processed",
        min_length=1,
        validation_alias=AliasChoices("MINIO_BUCKET_PROCESSED", "S3_BUCKET_PROCESSED"),
    )
    s3_region: str = Field(
        default="us-east-1",
        min_length=1,
        validation_alias=AliasChoices("S3_REGION", "MINIO_REGION", "AWS_DEFAULT_REGION"),
    )

    # AI & LLM Provider
    ai_provider: AIProviderType = Field(default="none", validation_alias="AI_PROVIDER")
    llm_api_key: SecretStr | None = Field(
        default=None,
        validation_alias=AliasChoices("LLM_API_KEY", "GEMINI_API_KEY"),
    )
    llm_model: str = Field(
        default=DEFAULT_GEMINI_LLM_MODEL,
        min_length=1,
        validation_alias="LLM_MODEL",
    )
    llm_base_url: str | None = Field(default=None, validation_alias="LLM_BASE_URL")
    ai_request_timeout_seconds: float = Field(
        default=30.0,
        gt=0,
        validation_alias="AI_REQUEST_TIMEOUT_SECONDS",
    )

    # Worker settings
    worker_max_jobs: int = Field(default=10, ge=1, le=200, validation_alias="WORKER_MAX_JOBS")
    worker_job_timeout_seconds: int = Field(
        default=120,
        ge=5,
        validation_alias="WORKER_JOB_TIMEOUT_SECONDS",
    )
    worker_max_tries: int = Field(default=3, ge=1, le=20, validation_alias="WORKER_MAX_TRIES")

    @field_validator("log_level", mode="before")
    @classmethod
    def _normalize_log_level(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip().upper()
        return value

    @field_validator("redis_password", "llm_api_key", mode="before")
    @classmethod
    def _empty_secret_to_none(cls, value: object) -> object:
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @field_validator("api_prefix")
    @classmethod
    def _normalize_api_prefix(cls, value: str) -> str:
        cleaned = value.strip().strip("/")
        return f"/{cleaned}" if cleaned else ""

    @model_validator(mode="after")
    def _validate_production(self) -> Settings:
        if self.app_env == "production":
            access = self.jwt_access_secret.get_secret_value()
            refresh = self.jwt_refresh_secret.get_secret_value()
            if "dev-only" in access or len(access) < 32:
                raise ValueError("JWT_ACCESS_SECRET must be >= 32 characters in production")
            if "dev-only" in refresh or len(refresh) < 32:
                raise ValueError("JWT_REFRESH_SECRET must be >= 32 characters in production")
            if self.ai_provider in {"gemini", "openai", "anthropic"} and self.llm_api_key is None:
                raise ValueError(
                    f"LLM_API_KEY / GEMINI_API_KEY is required when AI_PROVIDER={self.ai_provider}"
                )
        return self

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"

    @property
    def is_test(self) -> bool:
        return self.app_env == "test"

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.cors_origins_raw.split(",") if o.strip()]

    @property
    def effective_log_format(self) -> LogFormat:
        if self.log_format is not None:
            return self.log_format
        return "json" if self.app_env in {"production", "staging"} else "console"

    @property
    def postgres_dsn(self) -> str:
        """SQLAlchemy 2.x psycopg3 DSN for PostgreSQL connectivity."""
        if self.database_url is not None:
            raw = self.database_url.get_secret_value()
            if raw.startswith("postgresql://"):
                return raw.replace("postgresql://", "postgresql+psycopg://", 1)
            if raw.startswith("postgres://"):
                return raw.replace("postgres://", "postgresql+psycopg://", 1)
            return raw

        user = quote_plus(self.postgres_user)
        password = quote_plus(self.postgres_password.get_secret_value())
        return (
            f"postgresql+psycopg://{user}:{password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    @property
    def postgres_dsn_safe(self) -> str:
        return _mask_url_credentials(self.postgres_dsn)

    @property
    def redis_dsn(self) -> str:
        if self.redis_url is not None:
            return self.redis_url.get_secret_value()
        if self.redis_password is not None:
            password = quote_plus(self.redis_password.get_secret_value())
            return f"redis://:{password}@{self.redis_host}:{self.redis_port}/{self.redis_db}"
        return f"redis://{self.redis_host}:{self.redis_port}/{self.redis_db}"

    @property
    def redis_dsn_safe(self) -> str:
        return _mask_url_credentials(self.redis_dsn)

    @property
    def s3_endpoint_url(self) -> str:
        endpoint = self.minio_endpoint.strip()
        if endpoint.startswith(("http://", "https://")):
            return endpoint.rstrip("/")
        scheme = "https" if self.minio_use_ssl else "http"
        return f"{scheme}://{endpoint}:{self.minio_port}"

    def redacted_summary(self) -> dict[str, Any]:
        return {
            "app_env": self.app_env,
            "service_name": self.service_name,
            "api_port": self.api_port,
            "api_prefix": self.api_prefix,
            "log_level": self.log_level,
            "log_format": self.effective_log_format,
            "postgres_dsn": self.postgres_dsn_safe,
            "redis_dsn": self.redis_dsn_safe,
            "s3_endpoint_url": self.s3_endpoint_url,
            "minio_bucket_raw": self.minio_bucket_raw,
            "minio_bucket_processed": self.minio_bucket_processed,
            "ai_provider": self.ai_provider,
            "llm_model": self.llm_model,
            "llm_api_key_configured": self.llm_api_key is not None,
        }


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached runtime settings instance."""
    return Settings()


def load_settings(**overrides: object) -> Settings:
    """Construct a fresh Settings instance (primarily for testing)."""
    return Settings(**overrides)  # type: ignore[arg-type]
