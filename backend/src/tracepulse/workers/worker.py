"""ARQ worker configuration and CLI entrypoint for TracePulse background tasks."""

from typing import Any

from arq.connections import RedisSettings
from arq.worker import Worker, create_worker

from tracepulse.ai.providers.factory import create_llm_provider
from tracepulse.common.storage import S3ObjectStorageClient
from tracepulse.config.logging import configure_logging, get_logger
from tracepulse.config.settings import Settings, get_settings
from tracepulse.core.constants import WORKER_SERVICE_NAME
from tracepulse.database.session import PostgresClient
from tracepulse.telemetry.processing.processor import TelemetryBatchProcessor
from tracepulse.workers.tasks import process_telemetry_batch, run_ai_investigation

logger = get_logger(__name__)


async def on_startup(ctx: dict[str, Any]) -> None:
    """Initialize shared worker resources (PostgreSQL, MinIO, LLM provider)."""
    settings: Settings = ctx.get("settings") or get_settings()
    configure_logging(settings.log_level, settings.effective_log_format)
    ctx["settings"] = settings
    ctx["postgres"] = PostgresClient(settings)
    ctx["storage"] = S3ObjectStorageClient(settings)
    ctx["llm_provider"] = create_llm_provider(settings)
    ctx["telemetry_processor"] = TelemetryBatchProcessor()
    logger.info(
        "TracePulse ARQ worker initialized",
        extra={"service": WORKER_SERVICE_NAME, **settings.redacted_summary()},
    )


async def on_shutdown(ctx: dict[str, Any]) -> None:
    """Release worker database connection pools cleanly."""
    postgres: PostgresClient | None = ctx.get("postgres")
    if postgres is not None:
        await postgres.async_dispose()
        postgres.dispose()
    logger.info("TracePulse ARQ worker shutdown complete")


class WorkerSettings:
    """ARQ WorkerSettings binding TracePulse tasks and Redis configuration."""

    functions = [process_telemetry_batch, run_ai_investigation]
    on_startup = on_startup
    on_shutdown = on_shutdown
    _settings = get_settings()
    redis_settings = RedisSettings.from_dsn(_settings.redis_dsn)
    queue_name = _settings.arq_queue_name
    max_jobs = _settings.worker_max_jobs
    job_timeout = _settings.worker_job_timeout_seconds
    max_tries = _settings.worker_max_tries


def build_worker(settings: Settings | None = None) -> Worker:
    """Build an ARQ Worker instance without immediately starting its loop."""
    resolved = settings or get_settings()
    settings_dict: dict[str, Any] = {
        "functions": WorkerSettings.functions,
        "on_startup": on_startup,
        "on_shutdown": on_shutdown,
        "redis_settings": RedisSettings.from_dsn(resolved.redis_dsn),
        "queue_name": resolved.arq_queue_name,
        "max_jobs": resolved.worker_max_jobs,
        "job_timeout": resolved.worker_job_timeout_seconds,
        "max_tries": resolved.worker_max_tries,
        "ctx": {"settings": resolved},
    }
    return create_worker(settings_dict)


def cli() -> int:
    """Synchronous CLI entrypoint for running the TracePulse ARQ worker."""
    settings = get_settings()
    configure_logging(settings.log_level, settings.effective_log_format)
    worker = build_worker(settings)
    worker.run()
    return 0


if __name__ == "__main__":
    raise SystemExit(cli())
