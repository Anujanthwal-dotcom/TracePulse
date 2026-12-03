"""Monitored application routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.auth import resolve_active_organization_id
from tracepulse.api.dependencies.db import get_db_session
from tracepulse.schemas.application import ApplicationResponse, CreateApplicationRequest
from tracepulse.services.application_service import ApplicationService

router = APIRouter(prefix="/applications", tags=["Applications"])


@router.get("", response_model=list[ApplicationResponse])
async def list_applications(
    project_id: UUID | None = Query(default=None, alias="projectId"),
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> list[ApplicationResponse]:
    return await ApplicationService(session).list_applications(
        organization_id,
        project_id=project_id,
    )


@router.post("", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
async def create_application(
    dto: CreateApplicationRequest,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> ApplicationResponse:
    return await ApplicationService(session).create_application(organization_id, dto)


@router.get("/{application_id}", response_model=ApplicationResponse)
async def get_application(
    application_id: UUID,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> ApplicationResponse:
    return await ApplicationService(session).get_application(organization_id, application_id)
