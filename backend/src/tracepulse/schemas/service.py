"""Pydantic schemas for service health and overview dashboards."""

from datetime import datetime

from tracepulse.schemas.common import CamelSchema


class ServiceHealthResponse(CamelSchema):
    service_name: str
    environment: str
    request_rate: float
    error_rate: float
    p50_latency_ms: float
    p95_latency_ms: float
    p99_latency_ms: float
    status: str
    dependencies: list[str] = []
    updated_at: datetime | None = None


class OverviewMetricsResponse(CamelSchema):
    total_applications: int
    active_services: int
    open_incidents: int
    error_rate_percent: float
    p95_latency_ms: float
    logs_last_24h: int
    traces_last_24h: int
