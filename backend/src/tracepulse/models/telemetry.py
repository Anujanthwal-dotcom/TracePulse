"""SQLAlchemy ORM models for OpenTelemetry logs, metrics, traces, and service health."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime, Float, ForeignKey, Index, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from tracepulse.core.constants import ProcessingStatus
from tracepulse.database.base import Base, JSONType, TimestampMixin, UUIDPrimaryKeyMixin, utc_now


class TelemetryBatch(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "telemetry_batches"
    __table_args__ = (
        Index("ix_telemetry_batches_org_status", "organization_id", "status"),
        Index("ix_telemetry_batches_app_id", "application_id"),
    )

    organization_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
    )
    application_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("applications.id", ondelete="SET NULL"),
        nullable=True,
    )
    telemetry_type: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(
        String(32),
        default=ProcessingStatus.PENDING.value,
        nullable=False,
    )
    record_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    raw_object_key: Mapped[str | None] = mapped_column(String(512), nullable=True)
    processed_object_key: Mapped[str | None] = mapped_column(String(512), nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    processed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class LogRecord(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "log_records"
    __table_args__ = (
        Index("ix_log_records_org_ts", "organization_id", "timestamp"),
        Index("ix_log_records_service_level", "service_name", "severity"),
        Index("ix_log_records_trace_id", "trace_id"),
    )

    organization_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
    )
    application_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("applications.id", ondelete="SET NULL"),
        nullable=True,
    )
    service_name: Mapped[str] = mapped_column(String(160), nullable=False)
    environment: Mapped[str] = mapped_column(String(64), default="production", nullable=False)
    severity: Mapped[str] = mapped_column(String(16), default="INFO", nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    trace_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    span_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    attributes: Mapped[dict[str, object] | None] = mapped_column(JSONType, nullable=True)
    resource_attributes: Mapped[dict[str, object] | None] = mapped_column(JSONType, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )


class MetricSample(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "metric_samples"
    __table_args__ = (
        Index("ix_metric_samples_org_name_ts", "organization_id", "name", "timestamp"),
        Index("ix_metric_samples_service", "service_name"),
    )

    organization_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
    )
    application_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("applications.id", ondelete="SET NULL"),
        nullable=True,
    )
    service_name: Mapped[str] = mapped_column(String(160), nullable=False)
    environment: Mapped[str] = mapped_column(String(64), default="production", nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    metric_type: Mapped[str] = mapped_column(String(32), default="gauge", nullable=False)
    value: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[str | None] = mapped_column(String(32), nullable=True)
    attributes: Mapped[dict[str, object] | None] = mapped_column(JSONType, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )


class TraceSpan(Base, UUIDPrimaryKeyMixin):
    __tablename__ = "trace_spans"
    __table_args__ = (
        Index("ix_trace_spans_org_start", "organization_id", "start_time"),
        Index("ix_trace_spans_trace_id", "trace_id"),
        Index("ix_trace_spans_service_op", "service_name", "operation_name"),
    )

    organization_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
    )
    application_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("applications.id", ondelete="SET NULL"),
        nullable=True,
    )
    trace_id: Mapped[str] = mapped_column(String(64), nullable=False)
    span_id: Mapped[str] = mapped_column(String(32), nullable=False)
    parent_span_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    service_name: Mapped[str] = mapped_column(String(160), nullable=False)
    operation_name: Mapped[str] = mapped_column(String(256), nullable=False)
    kind: Mapped[str] = mapped_column(String(32), default="SERVER", nullable=False)
    status_code: Mapped[str] = mapped_column(String(16), default="OK", nullable=False)
    duration_ms: Mapped[float] = mapped_column(Float, nullable=False)
    attributes: Mapped[dict[str, object] | None] = mapped_column(JSONType, nullable=True)
    start_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )
    end_time: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )


class ServiceHealthSnapshot(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "service_health_snapshots"
    __table_args__ = (Index("ix_service_health_org_service", "organization_id", "service_name"),)

    organization_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
    )
    service_name: Mapped[str] = mapped_column(String(160), nullable=False)
    environment: Mapped[str] = mapped_column(String(64), default="production", nullable=False)
    request_rate: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    error_rate: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    p50_latency_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    p95_latency_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    p99_latency_ms: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="healthy", nullable=False)
    dependencies: Mapped[list[str] | None] = mapped_column(JSONType, nullable=True)
