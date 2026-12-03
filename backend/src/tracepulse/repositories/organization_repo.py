"""Repository for organization and membership persistence."""

from uuid import UUID

from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from tracepulse.core.constants import OrganizationRole
from tracepulse.models.auth import Organization, OrganizationMembership


class OrganizationRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_slug(self, slug: str) -> Organization | None:
        stmt = select(Organization).where(Organization.slug == slug)
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def get_by_id(self, organization_id: UUID) -> Organization | None:
        stmt = select(Organization).where(Organization.id == organization_id)
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def create_with_owner(
        self,
        *,
        name: str,
        slug: str,
        owner_user_id: UUID,
    ) -> Organization:
        org = Organization(name=name, slug=slug)
        self._session.add(org)
        await self._session.flush()
        membership = OrganizationMembership(
            user_id=owner_user_id,
            organization_id=org.id,
            role=OrganizationRole.OWNER.value,
        )
        self._session.add(membership)
        await self._session.flush()
        return org

    async def list_for_user(self, user_id: UUID) -> list[OrganizationMembership]:
        stmt = (
            select(OrganizationMembership)
            .where(OrganizationMembership.user_id == user_id)
            .options(selectinload(OrganizationMembership.organization))
            .order_by(OrganizationMembership.created_at.asc())
        )
        return list((await self._session.execute(stmt)).scalars().all())

    async def get_membership(
        self,
        organization_id: UUID,
        user_id: UUID,
    ) -> OrganizationMembership | None:
        stmt = select(OrganizationMembership).where(
            OrganizationMembership.organization_id == organization_id,
            OrganizationMembership.user_id == user_id,
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def get_membership_by_id(
        self,
        organization_id: UUID,
        member_id: UUID,
    ) -> OrganizationMembership | None:
        stmt = (
            select(OrganizationMembership)
            .where(
                OrganizationMembership.id == member_id,
                OrganizationMembership.organization_id == organization_id,
            )
            .options(selectinload(OrganizationMembership.user))
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def list_members(self, organization_id: UUID) -> list[OrganizationMembership]:
        stmt = (
            select(OrganizationMembership)
            .where(OrganizationMembership.organization_id == organization_id)
            .options(selectinload(OrganizationMembership.user))
            .order_by(OrganizationMembership.created_at.asc())
        )
        return list((await self._session.execute(stmt)).scalars().all())

    async def add_member(
        self,
        *,
        organization_id: UUID,
        user_id: UUID,
        role: OrganizationRole,
    ) -> OrganizationMembership:
        membership = OrganizationMembership(
            organization_id=organization_id,
            user_id=user_id,
            role=role.value,
        )
        self._session.add(membership)
        await self._session.flush()
        return membership

    async def update_member_role(
        self,
        member_id: UUID,
        role: OrganizationRole,
    ) -> None:
        stmt = (
            update(OrganizationMembership)
            .where(OrganizationMembership.id == member_id)
            .values(role=role.value)
        )
        await self._session.execute(stmt)

    async def delete_member(self, member_id: UUID) -> None:
        stmt = delete(OrganizationMembership).where(OrganizationMembership.id == member_id)
        await self._session.execute(stmt)

    async def count_other_owners(self, organization_id: UUID, excluding_member_id: UUID) -> int:
        stmt = select(func.count(OrganizationMembership.id)).where(
            OrganizationMembership.organization_id == organization_id,
            OrganizationMembership.role == OrganizationRole.OWNER.value,
            OrganizationMembership.id != excluding_member_id,
        )
        return int((await self._session.execute(stmt)).scalar_one())
