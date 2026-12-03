"""Organization workspace and membership management service."""

from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.common.normalization import normalize_email, normalize_slug
from tracepulse.core.constants import OrganizationRole
from tracepulse.core.exceptions import (
    BadRequestError,
    ConflictError,
    ForbiddenError,
    NotFoundError,
)
from tracepulse.models.auth import OrganizationMembership
from tracepulse.repositories.organization_repo import OrganizationRepository
from tracepulse.repositories.user_repo import UserRepository
from tracepulse.schemas.organization import (
    AddOrganizationMemberRequest,
    CreateOrganizationRequest,
    OrganizationMemberResponse,
    OrganizationSummaryResponse,
    OrganizationUserBrief,
    UpdateMemberRoleRequest,
)


class OrganizationService:
    def __init__(self, session: AsyncSession) -> None:
        self._orgs = OrganizationRepository(session)
        self._users = UserRepository(session)

    async def create_organization(
        self,
        user_id: UUID,
        dto: CreateOrganizationRequest,
    ) -> OrganizationSummaryResponse:
        slug = normalize_slug(dto.slug or dto.name)
        if not slug:
            raise BadRequestError("Organization slug cannot be empty")

        existing = await self._orgs.get_by_slug(slug)
        if existing is not None:
            raise ConflictError(f"Organization slug '{slug}' is already in use")

        org = await self._orgs.create_with_owner(
            name=dto.name.strip(),
            slug=slug,
            owner_user_id=user_id,
        )
        return OrganizationSummaryResponse(
            id=org.id,
            name=org.name,
            slug=org.slug,
            role=OrganizationRole.OWNER,
            created_at=org.created_at,
            updated_at=org.updated_at,
        )

    async def list_for_user(self, user_id: UUID) -> list[OrganizationSummaryResponse]:
        memberships = await self._orgs.list_for_user(user_id)
        return [
            OrganizationSummaryResponse(
                id=m.organization.id,
                name=m.organization.name,
                slug=m.organization.slug,
                role=OrganizationRole(m.role),
                created_at=m.organization.created_at,
                updated_at=m.organization.updated_at,
            )
            for m in memberships
        ]

    async def get_by_id_for_user(
        self,
        organization_id: UUID,
        user_id: UUID,
    ) -> OrganizationSummaryResponse:
        membership = await self.ensure_membership(organization_id, user_id)
        org = await self._orgs.get_by_id(organization_id)
        if org is None:
            raise NotFoundError("Organization not found")
        return OrganizationSummaryResponse(
            id=org.id,
            name=org.name,
            slug=org.slug,
            role=OrganizationRole(membership.role),
            created_at=org.created_at,
            updated_at=org.updated_at,
        )

    async def list_members(
        self,
        organization_id: UUID,
        user_id: UUID,
    ) -> list[OrganizationMemberResponse]:
        await self.ensure_membership(organization_id, user_id)
        members = await self._orgs.list_members(organization_id)
        return [
            OrganizationMemberResponse(
                id=m.id,
                user_id=m.user_id,
                role=OrganizationRole(m.role),
                created_at=m.created_at,
                user=OrganizationUserBrief(
                    id=m.user.id,
                    email=m.user.email,
                    name=m.user.name,
                ),
            )
            for m in members
        ]

    async def add_member(
        self,
        organization_id: UUID,
        dto: AddOrganizationMemberRequest,
    ) -> OrganizationMemberResponse:
        target_user = await self._users.get_by_email(normalize_email(dto.email))
        if target_user is None:
            raise NotFoundError("Target user account does not exist")

        existing = await self._orgs.get_membership(organization_id, target_user.id)
        if existing is not None:
            raise ConflictError("User is already a member of this organization")

        membership = await self._orgs.add_member(
            organization_id=organization_id,
            user_id=target_user.id,
            role=dto.role,
        )
        return OrganizationMemberResponse(
            id=membership.id,
            user_id=membership.user_id,
            role=OrganizationRole(membership.role),
            created_at=membership.created_at,
            user=OrganizationUserBrief(
                id=target_user.id,
                email=target_user.email,
                name=target_user.name,
            ),
        )

    async def update_member_role(
        self,
        organization_id: UUID,
        member_id: UUID,
        dto: UpdateMemberRoleRequest,
    ) -> OrganizationMemberResponse:
        target = await self._orgs.get_membership_by_id(organization_id, member_id)
        if target is None:
            raise NotFoundError("Organization membership not found")

        if target.role == OrganizationRole.OWNER.value and dto.role != OrganizationRole.OWNER:
            await self._ensure_another_owner_exists(organization_id, target.id)

        await self._orgs.update_member_role(target.id, dto.role)
        return OrganizationMemberResponse(
            id=target.id,
            user_id=target.user_id,
            role=dto.role,
            created_at=target.created_at,
            user=OrganizationUserBrief(
                id=target.user.id,
                email=target.user.email,
                name=target.user.name,
            ),
        )

    async def remove_member(self, organization_id: UUID, member_id: UUID) -> dict[str, bool]:
        target = await self._orgs.get_membership_by_id(organization_id, member_id)
        if target is None:
            raise NotFoundError("Organization membership not found")

        if target.role == OrganizationRole.OWNER.value:
            await self._ensure_another_owner_exists(organization_id, target.id)

        await self._orgs.delete_member(target.id)
        return {"removed": True}

    async def ensure_membership(
        self,
        organization_id: UUID,
        user_id: UUID,
    ) -> OrganizationMembership:
        membership = await self._orgs.get_membership(organization_id, user_id)
        if membership is None:
            raise ForbiddenError("You do not have access to this organization")
        return membership

    async def _ensure_another_owner_exists(
        self,
        organization_id: UUID,
        excluding_member_id: UUID,
    ) -> None:
        other_owners = await self._orgs.count_other_owners(organization_id, excluding_member_id)
        if other_owners == 0:
            raise BadRequestError("Organization must retain at least one OWNER")
