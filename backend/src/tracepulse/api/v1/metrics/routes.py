"""Metrics exploration routes."""

from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.auth import resolve_active_organization_id
from tracepulse.api.dependencies.db import get_db_session
from tracepulse.schemas.common import PaginatedResponse
from tracepulse.schemas.telemetry import MetricSampleResponse
from tracepulse.services.telemetry_service import TelemetryService

router = APIRouter(prefix="/metrics", tags=["Metrics"])


@router.get("", response_model=PaginatedResponse[MetricSampleResponse])
async def list_metrics(
    service_name: str | None = Query(default=None, alias="serviceName"),
    name: str | None = Query(default=None),
    start_time: datetime | None = Query(default=None, alias="startTime"),
    end_time: datetime | None = Query(default=None, alias="endTime"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=100, ge=1, le=200),
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> PaginatedResponse[MetricSampleResponse]:
    return await TelemetryService(session).query_metrics(
        organization_id,
        service_name=service_name,
        name=name,
        start_time=start_time,
        end_time=end_time,
        page=page,
        limit=limit,
    )
