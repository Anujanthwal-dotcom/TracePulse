"""Project management service."""

from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.common.normalization import normalize_slug
from tracepulse.core.exceptions import BadRequestError, ConflictError, NotFoundError
from tracepulse.repositories.project_repo import ProjectRepository
from tracepulse.schemas.project import (
    CreateProjectRequest,
    ProjectResponse,
    UpdateProjectRequest,
)


class ProjectService:
    def __init__(self, session: AsyncSession) -> None:
        self._projects = ProjectRepository(session)

    async def list_projects(self, organization_id: UUID) -> list[ProjectResponse]:
        rows = await self._projects.list_for_org(organization_id)
        return [ProjectResponse.model_validate(row) for row in rows]

    async def get_project(self, organization_id: UUID, project_id: UUID) -> ProjectResponse:
        project = await self._projects.get_by_id(organization_id, project_id)
        if project is None:
            raise NotFoundError("Project not found")
        return ProjectResponse.model_validate(project)

    async def create_project(
        self,
        organization_id: UUID,
        dto: CreateProjectRequest,
    ) -> ProjectResponse:
        slug = normalize_slug(dto.slug or dto.name)
        if not slug:
            raise BadRequestError("Project slug cannot be empty")
        if await self._projects.get_by_slug(organization_id, slug) is not None:
            raise ConflictError(f"Project slug '{slug}' already exists in this organization")

        project = await self._projects.create(
            organization_id=organization_id,
            name=dto.name.strip(),
            slug=slug,
            description=dto.description,
        )
        return ProjectResponse.model_validate(project)

    async def update_project(
        self,
        organization_id: UUID,
        project_id: UUID,
        dto: UpdateProjectRequest,
    ) -> ProjectResponse:
        project = await self._projects.get_by_id(organization_id, project_id)
        if project is None:
            raise NotFoundError("Project not found")
        if dto.name is not None:
            project.name = dto.name.strip()
        if dto.description is not None:
            project.description = dto.description
        return ProjectResponse.model_validate(project)
