"""Repository for TracePulse projects."""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.models.project import Project


class ProjectRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_slug(self, organization_id: UUID, slug: str) -> Project | None:
        stmt = select(Project).where(
            Project.organization_id == organization_id,
            Project.slug == slug,
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def get_by_id(self, organization_id: UUID, project_id: UUID) -> Project | None:
        stmt = select(Project).where(
            Project.id == project_id,
            Project.organization_id == organization_id,
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def list_for_org(self, organization_id: UUID) -> list[Project]:
        stmt = (
            select(Project)
            .where(Project.organization_id == organization_id)
            .order_by(Project.created_at.desc())
        )
        return list((await self._session.execute(stmt)).scalars().all())

    async def create(
        self,
        *,
        organization_id: UUID,
        name: str,
        slug: str,
        description: str | None,
    ) -> Project:
        project = Project(
            organization_id=organization_id,
            name=name,
            slug=slug,
            description=description,
        )
        self._session.add(project)
        await self._session.flush()
        return project
