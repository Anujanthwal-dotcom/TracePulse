"""Monitored application service."""

from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.common.normalization import normalize_slug
from tracepulse.core.exceptions import BadRequestError, ConflictError, NotFoundError
from tracepulse.repositories.application_repo import ApplicationRepository
from tracepulse.repositories.project_repo import ProjectRepository
from tracepulse.schemas.application import ApplicationResponse, CreateApplicationRequest


class ApplicationService:
    def __init__(self, session: AsyncSession) -> None:
        self._apps = ApplicationRepository(session)
        self._projects = ProjectRepository(session)

    async def list_applications(
        self,
        organization_id: UUID,
        *,
        project_id: UUID | None = None,
    ) -> list[ApplicationResponse]:
        rows = await self._apps.list_for_org(organization_id, project_id=project_id)
        return [ApplicationResponse.model_validate(row) for row in rows]

    async def get_application(
        self,
        organization_id: UUID,
        application_id: UUID,
    ) -> ApplicationResponse:
        app = await self._apps.get_by_id(organization_id, application_id)
        if app is None:
            raise NotFoundError("Application not found")
        return ApplicationResponse.model_validate(app)

    async def create_application(
        self,
        organization_id: UUID,
        dto: CreateApplicationRequest,
    ) -> ApplicationResponse:
        project = await self._projects.get_by_id(organization_id, dto.project_id)
        if project is None:
            raise NotFoundError("Project not found in organization")

        slug = normalize_slug(dto.slug or dto.name)
        if not slug:
            raise BadRequestError("Application slug cannot be empty")
        if await self._apps.get_by_slug(dto.project_id, slug) is not None:
            raise ConflictError(f"Application slug '{slug}' already exists in project")

        app = await self._apps.create(
            organization_id=organization_id,
            project_id=dto.project_id,
            name=dto.name.strip(),
            slug=slug,
            environment=dto.environment.strip().lower(),
            service_name=dto.service_name.strip(),
            language=dto.language,
            metadata_json=dto.metadata,
        )
        return ApplicationResponse.model_validate(app)
