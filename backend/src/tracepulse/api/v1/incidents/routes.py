"""Incident management routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.auth import resolve_active_organization_id
from tracepulse.api.dependencies.db import get_db_session
from tracepulse.schemas.common import PaginatedResponse
from tracepulse.schemas.incident import (
    CreateIncidentRequest,
    IncidentResponse,
    UpdateIncidentRequest,
)
from tracepulse.services.incident_service import IncidentService

router = APIRouter(prefix="/incidents", tags=["Incidents"])


@router.get("", response_model=PaginatedResponse[IncidentResponse])
async def list_incidents(
    status_filter: str | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> PaginatedResponse[IncidentResponse]:
    return await IncidentService(session).list_incidents(
        organization_id,
        status=status_filter,
        page=page,
        limit=limit,
    )


@router.post("", response_model=IncidentResponse, status_code=status.HTTP_201_CREATED)
async def create_incident(
    dto: CreateIncidentRequest,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> IncidentResponse:
    return await IncidentService(session).create_incident(organization_id, dto)


@router.get("/{incident_id}", response_model=IncidentResponse)
async def get_incident(
    incident_id: UUID,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> IncidentResponse:
    return await IncidentService(session).get_incident(organization_id, incident_id)


@router.patch("/{incident_id}", response_model=IncidentResponse)
async def update_incident(
    incident_id: UUID,
    dto: UpdateIncidentRequest,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> IncidentResponse:
    return await IncidentService(session).update_incident(organization_id, incident_id, dto)
