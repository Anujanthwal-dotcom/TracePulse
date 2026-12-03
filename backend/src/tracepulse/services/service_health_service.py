"""Service health and overview dashboard service."""

from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.analytics.observability import ObservabilityAnalytics
from tracepulse.schemas.service import OverviewMetricsResponse, ServiceHealthResponse


class ServiceHealthService:
    def __init__(self, session: AsyncSession) -> None:
        self._analytics = ObservabilityAnalytics(session)

    async def get_overview(self, organization_id: UUID) -> OverviewMetricsResponse:
        return await self._analytics.get_overview(organization_id)

    async def list_services(self, organization_id: UUID) -> list[ServiceHealthResponse]:
        return await self._analytics.list_services(organization_id)
