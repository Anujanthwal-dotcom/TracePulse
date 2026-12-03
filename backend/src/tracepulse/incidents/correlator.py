"""Incident correlation helpers linking telemetry signals to incident timelines."""

from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.repositories.telemetry_repo import TelemetryRepository


async def collect_incident_context(
    session: AsyncSession,
    *,
    organization_id: UUID,
    service_name: str | None = None,
    lookback_minutes: int = 60,
) -> dict[str, object]:
    """Gather recent error logs and slow/error spans for incident correlation."""
    repo = TelemetryRepository(session)
    since = datetime.now(tz=UTC) - timedelta(minutes=lookback_minutes)
    error_logs, total_error_logs = await repo.query_logs(
        organization_id,
        service_name=service_name,
        severity="ERROR",
        start_time=since,
        limit=25,
    )
    error_spans, total_error_spans = await repo.query_spans(
        organization_id,
        service_name=service_name,
        status_code="ERROR",
        limit=25,
    )
    return {
        "service_name": service_name,
        "lookback_minutes": lookback_minutes,
        "error_log_count": total_error_logs,
        "error_span_count": total_error_spans,
        "sample_logs": [
            {
                "timestamp": log.timestamp.isoformat(),
                "service": log.service_name,
                "severity": log.severity,
                "body": log.body,
                "trace_id": log.trace_id,
            }
            for log in error_logs[:10]
        ],
        "sample_spans": [
            {
                "trace_id": span.trace_id,
                "service": span.service_name,
                "operation": span.operation_name,
                "duration_ms": span.duration_ms,
                "status_code": span.status_code,
            }
            for span in error_spans[:10]
        ],
    }
