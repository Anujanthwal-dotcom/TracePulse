"""Repository for telemetry ingestion API keys."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.models.project import ApiKey


class ApiKeyRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_for_org(
        self,
        organization_id: UUID,
        *,
        application_id: UUID | None = None,
    ) -> list[ApiKey]:
        stmt = select(ApiKey).where(ApiKey.organization_id == organization_id)
        if application_id is not None:
            stmt = stmt.where(ApiKey.application_id == application_id)
        stmt = stmt.order_by(ApiKey.created_at.desc())
        return list((await self._session.execute(stmt)).scalars().all())

    async def get_by_id(self, organization_id: UUID, key_id: UUID) -> ApiKey | None:
        stmt = select(ApiKey).where(
            ApiKey.id == key_id,
            ApiKey.organization_id == organization_id,
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def get_active_by_hash(self, key_hash: str) -> ApiKey | None:
        stmt = select(ApiKey).where(
            ApiKey.key_hash == key_hash,
            ApiKey.is_active.is_(True),
            ApiKey.revoked_at.is_(None),
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def create(
        self,
        *,
        organization_id: UUID,
        application_id: UUID,
        name: str,
        key_prefix: str,
        key_hash: str,
    ) -> ApiKey:
        key = ApiKey(
            organization_id=organization_id,
            application_id=application_id,
            name=name,
            key_prefix=key_prefix,
            key_hash=key_hash,
        )
        self._session.add(key)
        await self._session.flush()
        return key

    async def revoke(self, key_id: UUID, *, revoked_at: datetime) -> None:
        stmt = (
            update(ApiKey).where(ApiKey.id == key_id).values(is_active=False, revoked_at=revoked_at)
        )
        await self._session.execute(stmt)

    async def touch_last_used(self, key_id: UUID, *, used_at: datetime) -> None:
        stmt = update(ApiKey).where(ApiKey.id == key_id).values(last_used_at=used_at)
        await self._session.execute(stmt)
