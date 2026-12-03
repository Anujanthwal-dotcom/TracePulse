"""OpenTelemetry and structured telemetry ingestion parser."""

from typing import Any

from tracepulse.core.exceptions import TelemetryValidationError
from tracepulse.schemas.telemetry import (
    LogIngestItem,
    MetricIngestItem,
    SpanIngestItem,
    TelemetryIngestRequest,
)


def parse_telemetry_payload(payload: dict[str, Any]) -> TelemetryIngestRequest:
    """Validate and parse raw telemetry ingestion JSON into typed OTel items."""
    try:
        return TelemetryIngestRequest.model_validate(payload)
    except Exception as exc:
        raise TelemetryValidationError(
            f"Invalid telemetry ingestion payload: {exc}",
            cause=exc,
        ) from exc


def extract_telemetry_counts(request: TelemetryIngestRequest) -> dict[str, int]:
    return {
        "logs": len(request.logs),
        "metrics": len(request.metrics),
        "spans": len(request.spans),
    }


__all__ = [
    "LogIngestItem",
    "MetricIngestItem",
    "SpanIngestItem",
    "TelemetryIngestRequest",
    "extract_telemetry_counts",
    "parse_telemetry_payload",
]
