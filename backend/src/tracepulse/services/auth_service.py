"""Authentication service implementing registration, login, and rotating refresh tokens."""

from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.common.normalization import normalize_email, normalize_slug
from tracepulse.config.settings import Settings
from tracepulse.core.constants import OrganizationRole
from tracepulse.core.exceptions import ConflictError, UnauthorizedError
from tracepulse.core.security import (
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
    hash_password,
    hash_token,
    verify_password,
)
from tracepulse.repositories.organization_repo import OrganizationRepository
from tracepulse.repositories.user_repo import UserRepository
from tracepulse.schemas.auth import (
    AuthenticatedUser,
    AuthTokensResponse,
    LoginRequest,
    LogoutRequest,
    LogoutResponse,
    OrganizationMembershipSummary,
    RegisterRequest,
)


class AuthService:
    def __init__(self, session: AsyncSession, settings: Settings) -> None:
        self._session = session
        self._settings = settings
        self._users = UserRepository(session)
        self._orgs = OrganizationRepository(session)

    async def register(self, dto: RegisterRequest) -> AuthTokensResponse:
        email = normalize_email(dto.email)
        existing = await self._users.get_by_email(email)
        if existing is not None:
            raise ConflictError("An account with this email already exists")

        password_hash = hash_password(dto.password)
        org_base_name = (dto.organization_name or "").strip() or f"{dto.name.strip()} Workspace"
        base_slug = normalize_slug(org_base_name) or "workspace"
        org_slug = f"{base_slug}-{str(uuid4())[:8]}"

        user = await self._users.create_user(
            email=email,
            password_hash=password_hash,
            name=dto.name.strip(),
        )
        org = await self._orgs.create_with_owner(
            name=org_base_name,
            slug=org_slug,
            owner_user_id=user.id,
        )

        auth_user = AuthenticatedUser(
            id=user.id,
            email=user.email,
            name=user.name,
            memberships=[
                OrganizationMembershipSummary(
                    organization_id=org.id,
                    role=OrganizationRole.OWNER,
                )
            ],
        )
        return await self._issue_session_tokens(auth_user)

    async def login(self, dto: LoginRequest) -> AuthTokensResponse:
        email = normalize_email(dto.email)
        user_record = await self._users.get_by_email(email)
        if user_record is None or not verify_password(user_record.password_hash, dto.password):
            raise UnauthorizedError("Invalid email or password")

        auth_user = AuthenticatedUser(
            id=user_record.id,
            email=user_record.email,
            name=user_record.name,
            memberships=[
                OrganizationMembershipSummary(
                    organization_id=m.organization_id,
                    role=OrganizationRole(m.role),
                )
                for m in user_record.memberships
            ],
        )
        return await self._issue_session_tokens(auth_user)

    async def refresh(self, refresh_token: str) -> AuthTokensResponse:
        payload = decode_refresh_token(
            refresh_token,
            self._settings.jwt_refresh_secret.get_secret_value(),
        )
        token_hash = hash_token(refresh_token)
        stored = await self._users.get_refresh_token_by_hash(token_hash)
        if stored is None or str(stored.user_id) != payload["sub"]:
            raise UnauthorizedError("Invalid refresh token")

        now = datetime.now(tz=UTC)
        if stored.revoked_at is not None:
            await self._users.revoke_family(stored.family_id, revoked_at=now)
            await self._session.commit()
            raise UnauthorizedError("Refresh token has been revoked")

        expires_at = (
            stored.expires_at.replace(tzinfo=UTC)
            if stored.expires_at.tzinfo is None
            else stored.expires_at
        )
        if expires_at <= now:
            raise UnauthorizedError("Refresh token has expired")

        user_record = await self._users.get_by_id_with_memberships(stored.user_id)
        if user_record is None:
            raise UnauthorizedError("User account no longer exists")

        auth_user = AuthenticatedUser(
            id=user_record.id,
            email=user_record.email,
            name=user_record.name,
            memberships=[
                OrganizationMembershipSummary(
                    organization_id=m.organization_id,
                    role=OrganizationRole(m.role),
                )
                for m in user_record.memberships
            ],
        )
        return await self._rotate_refresh_token(
            auth_user,
            previous_token_id=stored.id,
            family_id=stored.family_id,
        )

    async def logout(self, user_id: UUID, dto: LogoutRequest) -> LogoutResponse:
        now = datetime.now(tz=UTC)
        if dto.all_sessions:
            await self._users.revoke_all_for_user(user_id, revoked_at=now)
            return LogoutResponse(revoked=True)

        if dto.refresh_token:
            await self._users.revoke_by_hash(
                user_id=user_id,
                token_hash=hash_token(dto.refresh_token),
                revoked_at=now,
            )
        return LogoutResponse(revoked=True)

    async def _issue_session_tokens(self, user: AuthenticatedUser) -> AuthTokensResponse:
        family_id = uuid4()
        token_id = uuid4()
        access_token, expires_in = create_access_token(
            user_id=user.id,
            email=user.email,
            secret=self._settings.jwt_access_secret.get_secret_value(),
            ttl=self._settings.access_token_ttl,
        )
        refresh_token, expires_at = create_refresh_token(
            user_id=user.id,
            jti=token_id,
            family_id=family_id,
            secret=self._settings.jwt_refresh_secret.get_secret_value(),
            ttl=self._settings.refresh_token_ttl,
        )
        await self._users.create_refresh_token(
            token_id=token_id,
            user_id=user.id,
            family_id=family_id,
            token_hash=hash_token(refresh_token),
            expires_at=expires_at,
        )
        return AuthTokensResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=expires_in,
            user=user,
        )

    async def _rotate_refresh_token(
        self,
        user: AuthenticatedUser,
        *,
        previous_token_id: UUID,
        family_id: UUID,
    ) -> AuthTokensResponse:
        next_token_id = uuid4()
        now = datetime.now(tz=UTC)
        access_token, expires_in = create_access_token(
            user_id=user.id,
            email=user.email,
            secret=self._settings.jwt_access_secret.get_secret_value(),
            ttl=self._settings.access_token_ttl,
        )
        refresh_token, expires_at = create_refresh_token(
            user_id=user.id,
            jti=next_token_id,
            family_id=family_id,
            secret=self._settings.jwt_refresh_secret.get_secret_value(),
            ttl=self._settings.refresh_token_ttl,
        )
        await self._users.revoke_token(
            previous_token_id,
            revoked_at=now,
            replaced_by_token_id=next_token_id,
        )
        await self._users.create_refresh_token(
            token_id=next_token_id,
            user_id=user.id,
            family_id=family_id,
            token_hash=hash_token(refresh_token),
            expires_at=expires_at,
        )
        return AuthTokensResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=expires_in,
            user=user,
        )
