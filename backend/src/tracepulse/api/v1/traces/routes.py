"""Distributed tracing query routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.auth import resolve_active_organization_id
from tracepulse.api.dependencies.db import get_db_session
from tracepulse.schemas.common import PaginatedResponse
from tracepulse.schemas.telemetry import TraceSpanResponse, TraceSummaryResponse
from tracepulse.services.telemetry_service import TelemetryService

router = APIRouter(prefix="/traces", tags=["Traces"])


@router.get("", response_model=PaginatedResponse[TraceSummaryResponse])
async def list_traces(
    service_name: str | None = Query(default=None, alias="serviceName"),
    status_code: str | None = Query(default=None, alias="statusCode"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=50, ge=1, le=200),
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> PaginatedResponse[TraceSummaryResponse]:
    return await TelemetryService(session).list_traces(
        organization_id,
        service_name=service_name,
        status_code=status_code,
        page=page,
        limit=limit,
    )


@router.get("/{trace_id}", response_model=list[TraceSpanResponse])
async def get_trace_spans(
    trace_id: str,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> list[TraceSpanResponse]:
    return await TelemetryService(session).get_trace_spans(organization_id, trace_id)
