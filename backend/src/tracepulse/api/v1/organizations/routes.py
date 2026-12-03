"""Organization workspace and membership routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.auth import get_current_user, require_org_roles
from tracepulse.api.dependencies.db import get_db_session
from tracepulse.core.constants import OrganizationRole
from tracepulse.schemas.auth import AuthenticatedUser
from tracepulse.schemas.organization import (
    AddOrganizationMemberRequest,
    CreateOrganizationRequest,
    OrganizationMemberResponse,
    OrganizationSummaryResponse,
    UpdateMemberRoleRequest,
)
from tracepulse.services.organization_service import OrganizationService

router = APIRouter(prefix="/organizations", tags=["Organizations"])
_REQUIRE_OWNER_OR_ADMIN = Depends(require_org_roles(OrganizationRole.OWNER, OrganizationRole.ADMIN))
_REQUIRE_OWNER = Depends(require_org_roles(OrganizationRole.OWNER))


@router.post("", response_model=OrganizationSummaryResponse, status_code=status.HTTP_201_CREATED)
async def create_organization(
    dto: CreateOrganizationRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> OrganizationSummaryResponse:
    return await OrganizationService(session).create_organization(user.id, dto)


@router.get("", response_model=list[OrganizationSummaryResponse])
async def list_organizations(
    user: AuthenticatedUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> list[OrganizationSummaryResponse]:
    return await OrganizationService(session).list_for_user(user.id)


@router.get("/{organization_id}", response_model=OrganizationSummaryResponse)
async def get_organization(
    organization_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> OrganizationSummaryResponse:
    return await OrganizationService(session).get_by_id_for_user(organization_id, user.id)


@router.get("/{organization_id}/members", response_model=list[OrganizationMemberResponse])
async def list_members(
    organization_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> list[OrganizationMemberResponse]:
    return await OrganizationService(session).list_members(organization_id, user.id)


@router.post(
    "/{organization_id}/members",
    response_model=OrganizationMemberResponse,
    status_code=status.HTTP_201_CREATED,
)
async def add_member(
    organization_id: UUID,
    dto: AddOrganizationMemberRequest,
    _: UUID = _REQUIRE_OWNER_OR_ADMIN,
    session: AsyncSession = Depends(get_db_session),
) -> OrganizationMemberResponse:
    return await OrganizationService(session).add_member(organization_id, dto)


@router.patch(
    "/{organization_id}/members/{member_id}",
    response_model=OrganizationMemberResponse,
)
async def update_member_role(
    organization_id: UUID,
    member_id: UUID,
    dto: UpdateMemberRoleRequest,
    _: UUID = _REQUIRE_OWNER,
    session: AsyncSession = Depends(get_db_session),
) -> OrganizationMemberResponse:
    return await OrganizationService(session).update_member_role(organization_id, member_id, dto)


@router.delete("/{organization_id}/members/{member_id}")
async def remove_member(
    organization_id: UUID,
    member_id: UUID,
    _: UUID = _REQUIRE_OWNER_OR_ADMIN,
    session: AsyncSession = Depends(get_db_session),
) -> dict[str, bool]:
    return await OrganizationService(session).remove_member(organization_id, member_id)
