"""User profile service."""

from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.core.constants import OrganizationRole
from tracepulse.core.exceptions import NotFoundError
from tracepulse.repositories.user_repo import UserRepository
from tracepulse.schemas.auth import (
    AuthenticatedUser,
    OrganizationMembershipSummary,
    UserMembershipDetail,
    UserProfileResponse,
)


class UserService:
    def __init__(self, session: AsyncSession) -> None:
        self._users = UserRepository(session)

    async def get_authenticated_user(self, user_id: UUID) -> AuthenticatedUser | None:
        user = await self._users.get_by_id_with_memberships(user_id)
        if user is None:
            return None
        return AuthenticatedUser(
            id=user.id,
            email=user.email,
            name=user.name,
            memberships=[
                OrganizationMembershipSummary(
                    organization_id=m.organization_id,
                    role=OrganizationRole(m.role),
                )
                for m in user.memberships
            ],
        )

    async def get_profile(self, user_id: UUID) -> UserProfileResponse:
        user = await self._users.get_by_id_with_memberships(user_id)
        if user is None:
            raise NotFoundError("User not found")
        return UserProfileResponse(
            id=user.id,
            email=user.email,
            name=user.name,
            created_at=user.created_at,
            updated_at=user.updated_at,
            memberships=[
                UserMembershipDetail(
                    organization_id=m.organization_id,
                    organization_name=m.organization.name,
                    organization_slug=m.organization.slug,
                    role=OrganizationRole(m.role),
                )
                for m in user.memberships
            ],
        )

    async def update_profile(self, user_id: UUID, name: str) -> UserProfileResponse:
        await self._users.update_name(user_id, name.strip())
        return await self.get_profile(user_id)
