"""Authentication, organization RBAC, and telemetry API key dependencies."""

from collections.abc import Callable, Coroutine
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from fastapi import Depends, Header, Query, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.db import get_app_settings, get_db_session
from tracepulse.config.settings import Settings
from tracepulse.core.constants import OrganizationRole
from tracepulse.core.exceptions import BadRequestError, ForbiddenError, UnauthorizedError
from tracepulse.core.security import decode_access_token, hash_token
from tracepulse.repositories.api_key_repo import ApiKeyRepository
from tracepulse.repositories.application_repo import ApplicationRepository
from tracepulse.schemas.auth import AuthenticatedUser
from tracepulse.services.user_service import UserService

bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    session: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_app_settings),
) -> AuthenticatedUser:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise UnauthorizedError("Missing bearer authentication token")

    payload = decode_access_token(
        credentials.credentials,
        settings.jwt_access_secret.get_secret_value(),
    )
    try:
        user_id = UUID(str(payload["sub"]))
    except ValueError as exc:
        raise UnauthorizedError("Invalid subject identifier in token", cause=exc) from exc

    user = await UserService(session).get_authenticated_user(user_id)
    if user is None:
        raise UnauthorizedError("Authenticated user no longer exists")
    return user


def resolve_active_organization_id(
    user: AuthenticatedUser = Depends(get_current_user),
    x_organization_id: str | None = Header(default=None, alias="X-Organization-Id"),
    organization_id_query: UUID | None = Query(default=None, alias="organizationId"),
) -> UUID:
    """Resolve active organization UUID from header, query, or user's primary membership."""
    requested_id: UUID | None = organization_id_query
    if requested_id is None and x_organization_id:
        try:
            requested_id = UUID(x_organization_id.strip())
        except ValueError as exc:
            raise BadRequestError("Invalid X-Organization-Id header", cause=exc) from exc

    if requested_id is None:
        if not user.memberships:
            raise ForbiddenError("User does not belong to any organization")
        return user.memberships[0].organization_id

    if not any(m.organization_id == requested_id for m in user.memberships):
        raise ForbiddenError("You do not have access to this organization")
    return requested_id


def require_org_roles(*allowed_roles: OrganizationRole) -> Callable[..., Coroutine[Any, Any, UUID]]:
    """Dependency enforcing organization membership and required RBAC role."""

    async def _dependency(
        request: Request,
        user: AuthenticatedUser = Depends(get_current_user),
        x_organization_id: str | None = Header(default=None, alias="X-Organization-Id"),
    ) -> UUID:
        raw_org = request.path_params.get("organization_id") or x_organization_id
        if not raw_org:
            if len(user.memberships) == 1:
                org_id = user.memberships[0].organization_id
            else:
                raise BadRequestError("Organization identifier is required for this operation")
        else:
            try:
                org_id = UUID(str(raw_org))
            except ValueError as exc:
                raise BadRequestError("Invalid organization identifier", cause=exc) from exc

        membership = next((m for m in user.memberships if m.organization_id == org_id), None)
        if membership is None:
            raise ForbiddenError("You do not have access to this organization")
        if allowed_roles and membership.role not in allowed_roles:
            raise ForbiddenError("Insufficient organization permissions")
        return org_id

    return _dependency


class TelemetryAuthContext:
    """Resolved organization/application context for telemetry ingestion."""

    def __init__(
        self,
        *,
        organization_id: UUID,
        application_id: UUID | None = None,
        default_service_name: str | None = None,
        default_environment: str | None = None,
    ) -> None:
        self.organization_id = organization_id
        self.application_id = application_id
        self.default_service_name = default_service_name
        self.default_environment = default_environment


async def get_telemetry_auth_context(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    x_api_key: str | None = Header(default=None, alias="X-Api-Key"),
    x_organization_id: str | None = Header(default=None, alias="X-Organization-Id"),
    session: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_app_settings),
) -> TelemetryAuthContext:
    """Authenticate telemetry ingestion via either X-Api-Key or Bearer JWT."""
    if x_api_key:
        key_hash = hash_token(x_api_key.strip())
        repo = ApiKeyRepository(session)
        key = await repo.get_active_by_hash(key_hash)
        if key is None:
            raise UnauthorizedError("Invalid or revoked telemetry API key")
        await repo.touch_last_used(key.id, used_at=datetime.now(tz=UTC))
        app = await ApplicationRepository(session).get_by_id(
            key.organization_id, key.application_id
        )
        return TelemetryAuthContext(
            organization_id=key.organization_id,
            application_id=key.application_id,
            default_service_name=app.service_name if app else None,
            default_environment=app.environment if app else None,
        )

    user = await get_current_user(credentials, session=session, settings=settings)
    org_id = resolve_active_organization_id(user=user, x_organization_id=x_organization_id)
    return TelemetryAuthContext(organization_id=org_id, application_id=None)
