"""Pydantic schemas for authentication and user profiles."""

from datetime import datetime
from uuid import UUID

from pydantic import EmailStr, Field

from tracepulse.core.constants import OrganizationRole
from tracepulse.schemas.common import CamelSchema


class RegisterRequest(CamelSchema):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    organization_name: str | None = Field(default=None, max_length=160)


class LoginRequest(CamelSchema):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RefreshTokenRequest(CamelSchema):
    refresh_token: str | None = None


class LogoutRequest(CamelSchema):
    refresh_token: str | None = None
    all_sessions: bool = False


class OrganizationMembershipSummary(CamelSchema):
    organization_id: UUID
    role: OrganizationRole


class AuthenticatedUser(CamelSchema):
    id: UUID
    email: str
    name: str
    memberships: list[OrganizationMembershipSummary]


class AuthTokensResponse(CamelSchema):
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    expires_in: int
    user: AuthenticatedUser


class LogoutResponse(CamelSchema):
    revoked: bool


class UserMembershipDetail(CamelSchema):
    organization_id: UUID
    organization_name: str
    organization_slug: str
    role: OrganizationRole


class UserProfileResponse(CamelSchema):
    id: UUID
    email: str
    name: str
    created_at: datetime
    updated_at: datetime
    memberships: list[UserMembershipDetail]


class UpdateProfileRequest(CamelSchema):
    name: str = Field(min_length=2, max_length=120)
