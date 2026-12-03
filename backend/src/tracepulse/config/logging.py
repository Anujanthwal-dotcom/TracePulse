"""Structured logging with correlation IDs and secret redaction."""

import json
import logging
import sys
from collections.abc import Iterator, Mapping
from contextlib import contextmanager
from contextvars import ContextVar, Token
from datetime import UTC, datetime
from typing import Any, TextIO

_correlation_id_var: ContextVar[str | None] = ContextVar("correlation_id", default=None)
_request_user_id_var: ContextVar[str | None] = ContextVar("request_user_id", default=None)
_job_id_var: ContextVar[str | None] = ContextVar("job_id", default=None)

_SENSITIVE_MARKERS = ("password", "secret", "api_key", "apikey", "token", "authorization")
_STANDARD_LOG_ATTRS = frozenset(logging.makeLogRecord({}).__dict__.keys()) | {"message", "asctime"}


def _is_sensitive_key(key: str) -> bool:
    lowered = key.lower()
    return any(marker in lowered for marker in _SENSITIVE_MARKERS)


def redact_sensitive_mapping(data: Mapping[str, Any]) -> dict[str, Any]:
    """Return a copy of a mapping with sensitive keys redacted recursively."""
    sanitized: dict[str, Any] = {}
    for key, value in data.items():
        if _is_sensitive_key(key) and not isinstance(value, bool):
            sanitized[key] = "***REDACTED***"
        elif isinstance(value, Mapping):
            sanitized[key] = redact_sensitive_mapping(value)
        else:
            sanitized[key] = value
    return sanitized


def bind_log_context(
    *,
    correlation_id: str | None = None,
    user_id: str | None = None,
    job_id: str | None = None,
) -> tuple[Token[str | None] | None, Token[str | None] | None, Token[str | None] | None]:
    corr_token = _correlation_id_var.set(correlation_id) if correlation_id is not None else None
    user_token = _request_user_id_var.set(user_id) if user_id is not None else None
    job_token = _job_id_var.set(job_id) if job_id is not None else None
    return (corr_token, user_token, job_token)


def get_correlation_id() -> str | None:
    return _correlation_id_var.get()


@contextmanager
def log_context(
    *,
    correlation_id: str | None = None,
    user_id: str | None = None,
    job_id: str | None = None,
) -> Iterator[None]:
    corr_token, user_token, job_token = bind_log_context(
        correlation_id=correlation_id,
        user_id=user_id,
        job_id=job_id,
    )
    try:
        yield
    finally:
        if corr_token is not None:
            _correlation_id_var.reset(corr_token)
        if user_token is not None:
            _request_user_id_var.reset(user_token)
        if job_token is not None:
            _job_id_var.reset(job_token)


class ContextInjectionFilter(logging.Filter):
    """Inject active correlation, user, and job IDs onto log records."""

    def filter(self, record: logging.LogRecord) -> bool:
        record.correlation_id = getattr(record, "correlation_id", None) or _correlation_id_var.get()
        record.user_id = getattr(record, "user_id", None) or _request_user_id_var.get()
        record.job_id = getattr(record, "job_id", None) or _job_id_var.get()
        return True


def _extract_extra_fields(record: logging.LogRecord) -> dict[str, Any]:
    raw_extra = {
        k: v
        for k, v in record.__dict__.items()
        if k not in _STANDARD_LOG_ATTRS
        and k not in {"correlation_id", "user_id", "job_id"}
        and not k.startswith("_")
    }
    return redact_sensitive_mapping(raw_extra)


class StructuredJsonFormatter(logging.Formatter):
    """JSON log formatter for production log pipelines."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.fromtimestamp(record.created, tz=UTC).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "correlation_id": getattr(record, "correlation_id", None),
            "user_id": getattr(record, "user_id", None),
            "job_id": getattr(record, "job_id", None),
        }
        extra = _extract_extra_fields(record)
        if extra:
            payload["extra"] = extra
        if record.exc_info:
            payload["exception"] = self.formatException(record.exc_info)
        return json.dumps(payload, default=str)


class StructuredConsoleFormatter(logging.Formatter):
    """Human-readable structured log formatter for local development."""

    def format(self, record: logging.LogRecord) -> str:
        ts = datetime.fromtimestamp(record.created, tz=UTC).strftime("%Y-%m-%dT%H:%M:%S.%fZ")
        ctx_parts: list[str] = []
        for field_name in ("correlation_id", "user_id", "job_id"):
            value = getattr(record, field_name, None)
            if value:
                ctx_parts.append(f"{field_name}={value}")
        extra = _extract_extra_fields(record)
        for key, value in extra.items():
            ctx_parts.append(f"{key}={value}")
        ctx_suffix = f" | {' '.join(ctx_parts)}" if ctx_parts else ""
        base = f"{ts} [{record.levelname}] {record.name}: {record.getMessage()}{ctx_suffix}"
        if record.exc_info:
            return f"{base}\n{self.formatException(record.exc_info)}"
        return base


def configure_logging(
    level: str = "INFO",
    log_format: str = "console",
    *,
    stream: TextIO | None = None,
) -> logging.Logger:
    """Configure root and tracepulse loggers."""
    numeric_level = getattr(logging, level.upper(), None)
    if not isinstance(numeric_level, int):
        numeric_level = logging.INFO

    formatter: logging.Formatter = (
        StructuredJsonFormatter() if log_format == "json" else StructuredConsoleFormatter()
    )
    handler = logging.StreamHandler(stream or sys.stdout)
    handler.setLevel(numeric_level)
    handler.setFormatter(formatter)
    handler.addFilter(ContextInjectionFilter())

    root_logger = logging.getLogger()
    root_logger.handlers.clear()
    root_logger.setLevel(numeric_level)
    root_logger.addHandler(handler)

    for noisy_logger in ("botocore", "boto3", "urllib3", "s3transfer", "uvicorn.access"):
        logging.getLogger(noisy_logger).setLevel(max(numeric_level, logging.WARNING))

    return logging.getLogger("tracepulse")


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)
