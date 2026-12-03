"""Pydantic schemas for organizations and memberships."""

from datetime import datetime
from uuid import UUID

from pydantic import EmailStr, Field

from tracepulse.core.constants import OrganizationRole
from tracepulse.schemas.common import CamelSchema


class CreateOrganizationRequest(CamelSchema):
    name: str = Field(min_length=2, max_length=160)
    slug: str | None = Field(default=None, max_length=160)


class AddOrganizationMemberRequest(CamelSchema):
    email: EmailStr
    role: OrganizationRole = OrganizationRole.MEMBER


class UpdateMemberRoleRequest(CamelSchema):
    role: OrganizationRole


class OrganizationSummaryResponse(CamelSchema):
    id: UUID
    name: str
    slug: str
    role: OrganizationRole
    created_at: datetime
    updated_at: datetime


class OrganizationUserBrief(CamelSchema):
    id: UUID
    email: str
    name: str


class OrganizationMemberResponse(CamelSchema):
    id: UUID
    user_id: UUID
    role: OrganizationRole
    created_at: datetime
    user: OrganizationUserBrief
