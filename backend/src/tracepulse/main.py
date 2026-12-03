"""FastAPI application entrypoint and lifecycle management for TracePulse."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from tracepulse.api.v1.router import api_v1_router
from tracepulse.api.v1.telemetry.routes import otlp_router
from tracepulse.common.redis import RedisClient
from tracepulse.common.storage import S3ObjectStorageClient
from tracepulse.config.logging import configure_logging, get_logger
from tracepulse.config.settings import Settings, get_settings
from tracepulse.core.middleware import (
    CorrelationAndLoggingMiddleware,
    register_exception_handlers,
)
from tracepulse.database.session import PostgresClient
from tracepulse.workers.tasks import create_arq_pool

logger = get_logger(__name__)


def create_app(
    settings: Settings | None = None,
    *,
    postgres_client: PostgresClient | None = None,
    redis_client: RedisClient | None = None,
    storage_client: S3ObjectStorageClient | None = None,
) -> FastAPI:
    """Create and configure the TracePulse FastAPI application."""
    resolved = settings or get_settings()
    configure_logging(resolved.log_level, resolved.effective_log_format)

    @asynccontextmanager
    async def lifespan(app_instance: FastAPI) -> AsyncIterator[None]:
        app_instance.state.settings = resolved
        pg = postgres_client or PostgresClient(resolved)
        redis = redis_client or RedisClient(resolved)
        storage = (
            storage_client
            if storage_client is not None
            else (None if resolved.is_test else S3ObjectStorageClient(resolved))
        )

        app_instance.state.postgres = pg
        app_instance.state.redis = redis
        app_instance.state.storage = storage
        app_instance.state.arq_pool = None

        if not resolved.is_test:
            try:
                app_instance.state.arq_pool = await create_arq_pool(
                    resolved.redis_dsn,
                    queue_name=resolved.arq_queue_name,
                )
            except Exception as exc:
                logger.warning(
                    "ARQ Redis pool unavailable at startup; background job enqueue disabled",
                    extra={"error": str(exc)},
                )

        logger.info("TracePulse FastAPI application started", extra=resolved.redacted_summary())
        try:
            yield
        finally:
            arq_pool = getattr(app_instance.state, "arq_pool", None)
            if arq_pool is not None:
                await arq_pool.aclose()
            await redis.close()
            await pg.async_dispose()
            pg.dispose()
            logger.info("TracePulse FastAPI application shutdown complete")

    prefix = resolved.api_prefix
    app = FastAPI(
        title="TracePulse API",
        description=(
            "Unified Python FastAPI backend for TracePulse — AI-powered application "
            "observability, OpenTelemetry ingestion, incident management, and root-cause analysis."
        ),
        version="0.1.0",
        docs_url=f"{prefix}/docs",
        redoc_url=f"{prefix}/redoc",
        openapi_url=f"{prefix}/openapi.json",
        lifespan=lifespan,
    )

    app.add_middleware(CorrelationAndLoggingMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=[
            "Content-Type",
            "Authorization",
            "X-Correlation-Id",
            "X-Organization-Id",
            "X-Api-Key",
        ],
    )
    register_exception_handlers(app, is_production=resolved.is_production)
    app.include_router(api_v1_router, prefix=prefix)
    app.include_router(otlp_router)
    return app


app = create_app()


def cli() -> None:
    """Run the TracePulse FastAPI server using Uvicorn."""
    settings = get_settings()
    uvicorn.run(
        "tracepulse.main:app",
        host=settings.api_host,
        port=settings.api_port,
        reload=settings.app_env == "development",
    )


if __name__ == "__main__":
    cli()
