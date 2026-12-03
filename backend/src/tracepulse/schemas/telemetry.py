"""Pydantic schemas for OpenTelemetry ingestion and logs/metrics/traces queries."""

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import Field

from tracepulse.core.constants import LogSeverity, TelemetryType
from tracepulse.schemas.common import CamelSchema


class LogIngestItem(CamelSchema):
    timestamp: datetime | None = None
    severity: LogSeverity = LogSeverity.INFO
    body: str = Field(min_length=1)
    service_name: str | None = None
    environment: str | None = None
    trace_id: str | None = None
    span_id: str | None = None
    attributes: dict[str, Any] = Field(default_factory=dict)
    resource_attributes: dict[str, Any] = Field(default_factory=dict)


class MetricIngestItem(CamelSchema):
    timestamp: datetime | None = None
    name: str = Field(min_length=1, max_length=160)
    metric_type: str = Field(default="gauge", max_length=32)
    value: float
    unit: str | None = Field(default=None, max_length=32)
    service_name: str | None = None
    environment: str | None = None
    attributes: dict[str, Any] = Field(default_factory=dict)


class SpanIngestItem(CamelSchema):
    trace_id: str = Field(min_length=8, max_length=64)
    span_id: str = Field(min_length=4, max_length=32)
    parent_span_id: str | None = Field(default=None, max_length=32)
    service_name: str | None = None
    operation_name: str = Field(min_length=1, max_length=256)
    kind: str = Field(default="SERVER", max_length=32)
    status_code: str = Field(default="OK", max_length=16)
    duration_ms: float = Field(ge=0.0)
    start_time: datetime | None = None
    end_time: datetime | None = None
    attributes: dict[str, Any] = Field(default_factory=dict)


class TelemetryIngestRequest(CamelSchema):
    application_id: UUID | None = None
    service_name: str | None = None
    environment: str = "production"
    logs: list[LogIngestItem] = Field(default_factory=list)
    metrics: list[MetricIngestItem] = Field(default_factory=list)
    spans: list[SpanIngestItem] = Field(default_factory=list)


class TelemetryIngestResponse(CamelSchema):
    batch_ids: list[UUID]
    accepted_counts: dict[TelemetryType, int]
    status: str = "accepted"


class LogRecordResponse(CamelSchema):
    id: UUID
    organization_id: UUID
    application_id: UUID | None
    service_name: str
    environment: str
    severity: str
    body: str
    trace_id: str | None
    span_id: str | None
    attributes: dict[str, Any] | None = None
    timestamp: datetime


class MetricSampleResponse(CamelSchema):
    id: UUID
    organization_id: UUID
    application_id: UUID | None
    service_name: str
    environment: str
    name: str
    metric_type: str
    value: float
    unit: str | None
    attributes: dict[str, Any] | None = None
    timestamp: datetime


class TraceSpanResponse(CamelSchema):
    id: UUID
    organization_id: UUID
    application_id: UUID | None
    trace_id: str
    span_id: str
    parent_span_id: str | None
    service_name: str
    operation_name: str
    kind: str
    status_code: str
    duration_ms: float
    attributes: dict[str, Any] | None = None
    start_time: datetime
    end_time: datetime


class TraceSummaryResponse(CamelSchema):
    trace_id: str
    root_service: str
    root_operation: str
    span_count: int
    error_count: int
    duration_ms: float
    start_time: datetime
