"""Repository for monitored applications."""

from typing import Any
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.models.project import Application


class ApplicationRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_slug(self, project_id: UUID, slug: str) -> Application | None:
        stmt = select(Application).where(
            Application.project_id == project_id,
            Application.slug == slug,
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def get_by_id(self, organization_id: UUID, application_id: UUID) -> Application | None:
        stmt = select(Application).where(
            Application.id == application_id,
            Application.organization_id == organization_id,
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def list_for_org(
        self,
        organization_id: UUID,
        *,
        project_id: UUID | None = None,
    ) -> list[Application]:
        stmt = select(Application).where(Application.organization_id == organization_id)
        if project_id is not None:
            stmt = stmt.where(Application.project_id == project_id)
        stmt = stmt.order_by(Application.created_at.desc())
        return list((await self._session.execute(stmt)).scalars().all())

    async def count_for_org(self, organization_id: UUID) -> int:
        stmt = select(func.count(Application.id)).where(
            Application.organization_id == organization_id
        )
        return int((await self._session.execute(stmt)).scalar_one())

    async def create(
        self,
        *,
        organization_id: UUID,
        project_id: UUID,
        name: str,
        slug: str,
        environment: str,
        service_name: str,
        language: str | None,
        metadata_json: dict[str, Any] | None,
    ) -> Application:
        app = Application(
            organization_id=organization_id,
            project_id=project_id,
            name=name,
            slug=slug,
            environment=environment,
            service_name=service_name,
            language=language,
            metadata_json=metadata_json,
        )
        self._session.add(app)
        await self._session.flush()
        return app
