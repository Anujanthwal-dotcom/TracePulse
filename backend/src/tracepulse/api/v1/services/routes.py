"""Service health and overview dashboard routes."""

from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.auth import resolve_active_organization_id
from tracepulse.api.dependencies.db import get_db_session
from tracepulse.schemas.service import OverviewMetricsResponse, ServiceHealthResponse
from tracepulse.services.service_health_service import ServiceHealthService

router = APIRouter(prefix="/services", tags=["Services"])


@router.get("/overview", response_model=OverviewMetricsResponse)
async def get_overview_metrics(
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> OverviewMetricsResponse:
    return await ServiceHealthService(session).get_overview(organization_id)


@router.get("", response_model=list[ServiceHealthResponse])
async def list_services(
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> list[ServiceHealthResponse]:
    return await ServiceHealthService(session).list_services(organization_id)
