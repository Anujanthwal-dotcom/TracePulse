"""Telemetry normalization for logs, metrics, and OpenTelemetry spans."""

from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

from tracepulse.database.base import utc_now
from tracepulse.models.telemetry import LogRecord, MetricSample, TraceSpan
from tracepulse.schemas.telemetry import LogIngestItem, MetricIngestItem, SpanIngestItem


def _ensure_utc(ts: datetime | None) -> datetime:
    if ts is None:
        return utc_now()
    if ts.tzinfo is None:
        return ts.replace(tzinfo=UTC)
    return ts.astimezone(UTC)


def normalize_log_record(
    item: LogIngestItem,
    *,
    organization_id: UUID,
    application_id: UUID | None,
    default_service: str,
    default_environment: str,
) -> LogRecord:
    return LogRecord(
        organization_id=organization_id,
        application_id=application_id,
        service_name=(item.service_name or default_service).strip(),
        environment=(item.environment or default_environment).strip().lower(),
        severity=item.severity.value,
        body=item.body.strip(),
        trace_id=item.trace_id.strip() if item.trace_id else None,
        span_id=item.span_id.strip() if item.span_id else None,
        attributes=dict(item.attributes),
        resource_attributes=dict(item.resource_attributes),
        timestamp=_ensure_utc(item.timestamp),
    )


def normalize_metric_sample(
    item: MetricIngestItem,
    *,
    organization_id: UUID,
    application_id: UUID | None,
    default_service: str,
    default_environment: str,
) -> MetricSample:
    return MetricSample(
        organization_id=organization_id,
        application_id=application_id,
        service_name=(item.service_name or default_service).strip(),
        environment=(item.environment or default_environment).strip().lower(),
        name=item.name.strip(),
        metric_type=item.metric_type.strip().lower(),
        value=float(item.value),
        unit=item.unit,
        attributes=dict(item.attributes),
        timestamp=_ensure_utc(item.timestamp),
    )


def normalize_trace_span(
    item: SpanIngestItem,
    *,
    organization_id: UUID,
    application_id: UUID | None,
    default_service: str,
) -> TraceSpan:
    start_time = _ensure_utc(item.start_time)
    end_time = (
        _ensure_utc(item.end_time)
        if item.end_time
        else start_time + timedelta(milliseconds=item.duration_ms)
    )
    attrs: dict[str, Any] = dict(item.attributes)
    return TraceSpan(
        organization_id=organization_id,
        application_id=application_id,
        trace_id=item.trace_id.strip(),
        span_id=item.span_id.strip(),
        parent_span_id=item.parent_span_id.strip() if item.parent_span_id else None,
        service_name=(item.service_name or default_service).strip(),
        operation_name=item.operation_name.strip(),
        kind=item.kind.strip().upper(),
        status_code=item.status_code.strip().upper(),
        duration_ms=float(item.duration_ms),
        attributes=attrs,
        start_time=start_time,
        end_time=end_time,
    )
