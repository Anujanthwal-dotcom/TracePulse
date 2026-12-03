"""Project management routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.auth import resolve_active_organization_id
from tracepulse.api.dependencies.db import get_db_session
from tracepulse.schemas.project import (
    CreateProjectRequest,
    ProjectResponse,
    UpdateProjectRequest,
)
from tracepulse.services.project_service import ProjectService

router = APIRouter(prefix="/projects", tags=["Projects"])


@router.get("", response_model=list[ProjectResponse])
async def list_projects(
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> list[ProjectResponse]:
    return await ProjectService(session).list_projects(organization_id)


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(
    dto: CreateProjectRequest,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> ProjectResponse:
    return await ProjectService(session).create_project(organization_id, dto)


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: UUID,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> ProjectResponse:
    return await ProjectService(session).get_project(organization_id, project_id)


@router.patch("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: UUID,
    dto: UpdateProjectRequest,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> ProjectResponse:
    return await ProjectService(session).update_project(organization_id, project_id, dto)
