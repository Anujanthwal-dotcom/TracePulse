"""Observability analytics queries for overview KPIs and service health."""

from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.repositories.application_repo import ApplicationRepository
from tracepulse.repositories.incident_repo import IncidentRepository
from tracepulse.repositories.telemetry_repo import TelemetryRepository
from tracepulse.schemas.service import OverviewMetricsResponse, ServiceHealthResponse


class ObservabilityAnalytics:
    """Computes organization-scoped observability KPIs and service health summaries."""

    def __init__(self, session: AsyncSession) -> None:
        self._apps = ApplicationRepository(session)
        self._incidents = IncidentRepository(session)
        self._telemetry = TelemetryRepository(session)

    async def get_overview(self, organization_id: UUID) -> OverviewMetricsResponse:
        since_24h = datetime.now(tz=UTC) - timedelta(hours=24)
        total_apps = await self._apps.count_for_org(organization_id)
        open_incidents = await self._incidents.count_open(organization_id)
        logs_24h = await self._telemetry.count_logs_since(organization_id, since_24h)
        traces_24h = await self._telemetry.count_traces_since(organization_id, since_24h)
        services = await self._telemetry.list_service_health(organization_id)

        avg_error_rate = (
            round(sum(s.error_rate for s in services) / len(services), 2) if services else 0.0
        )
        avg_p95 = (
            round(sum(s.p95_latency_ms for s in services) / len(services), 2) if services else 0.0
        )

        return OverviewMetricsResponse(
            total_applications=total_apps,
            active_services=len(services),
            open_incidents=open_incidents,
            error_rate_percent=avg_error_rate,
            p95_latency_ms=avg_p95,
            logs_last_24h=logs_24h,
            traces_last_24h=traces_24h,
        )

    async def list_services(self, organization_id: UUID) -> list[ServiceHealthResponse]:
        snapshots = await self._telemetry.list_service_health(organization_id)
        return [
            ServiceHealthResponse(
                service_name=s.service_name,
                environment=s.environment,
                request_rate=s.request_rate,
                error_rate=s.error_rate,
                p50_latency_ms=s.p50_latency_ms,
                p95_latency_ms=s.p95_latency_ms,
                p99_latency_ms=s.p99_latency_ms,
                status=s.status,
                dependencies=list(s.dependencies or []),
                updated_at=s.updated_at,
            )
            for s in snapshots
        ]
