"""Shared constants and enumerations for TracePulse."""

from enum import StrEnum

SERVICE_NAME = "tracepulse-api"
WORKER_SERVICE_NAME = "tracepulse-worker"

CORRELATION_ID_HEADER = "x-correlation-id"
ORGANIZATION_ID_HEADER = "x-organization-id"
API_KEY_HEADER = "x-api-key"

REFRESH_COOKIE_NAME = "tp_refresh_token"
API_KEY_PREFIX = "tp_live_"

CONTRACT_VERSION: int = 1
IDEMPOTENCY_KEY_PREFIX: str = "tracepulse:idempotency:"
DEFAULT_IDEMPOTENCY_TTL_SECONDS: int = 86_400


class OrganizationRole(StrEnum):
    OWNER = "OWNER"
    ADMIN = "ADMIN"
    MEMBER = "MEMBER"


class TelemetryType(StrEnum):
    LOGS = "logs"
    METRICS = "metrics"
    TRACES = "traces"


class LogSeverity(StrEnum):
    TRACE = "TRACE"
    DEBUG = "DEBUG"
    INFO = "INFO"
    WARN = "WARN"
    ERROR = "ERROR"
    FATAL = "FATAL"


class AlertSeverity(StrEnum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class IncidentStatus(StrEnum):
    OPEN = "OPEN"
    ACKNOWLEDGED = "ACKNOWLEDGED"
    INVESTIGATING = "INVESTIGATING"
    RESOLVED = "RESOLVED"


class InvestigationStatus(StrEnum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    SUCCEEDED = "SUCCEEDED"
    FAILED = "FAILED"


class ProcessingStatus(StrEnum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    SUCCEEDED = "SUCCEEDED"
    FAILED = "FAILED"
