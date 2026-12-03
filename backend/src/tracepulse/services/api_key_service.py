"""Telemetry API key management service."""

from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.core.exceptions import NotFoundError
from tracepulse.core.security import generate_api_key
from tracepulse.repositories.api_key_repo import ApiKeyRepository
from tracepulse.repositories.application_repo import ApplicationRepository
from tracepulse.schemas.api_key import (
    ApiKeyCreatedResponse,
    ApiKeyResponse,
    CreateApiKeyRequest,
)


class ApiKeyService:
    def __init__(self, session: AsyncSession) -> None:
        self._keys = ApiKeyRepository(session)
        self._apps = ApplicationRepository(session)

    async def list_keys(
        self,
        organization_id: UUID,
        *,
        application_id: UUID | None = None,
    ) -> list[ApiKeyResponse]:
        rows = await self._keys.list_for_org(organization_id, application_id=application_id)
        return [ApiKeyResponse.model_validate(row) for row in rows]

    async def create_key(
        self,
        organization_id: UUID,
        dto: CreateApiKeyRequest,
    ) -> ApiKeyCreatedResponse:
        app = await self._apps.get_by_id(organization_id, dto.application_id)
        if app is None:
            raise NotFoundError("Application not found in organization")

        raw_key, key_prefix, key_hash = generate_api_key()
        key = await self._keys.create(
            organization_id=organization_id,
            application_id=dto.application_id,
            name=dto.name.strip(),
            key_prefix=key_prefix,
            key_hash=key_hash,
        )
        base = ApiKeyResponse.model_validate(key)
        return ApiKeyCreatedResponse(**base.model_dump(), raw_key=raw_key)

    async def revoke_key(self, organization_id: UUID, key_id: UUID) -> dict[str, bool]:
        key = await self._keys.get_by_id(organization_id, key_id)
        if key is None:
            raise NotFoundError("API key not found")
        await self._keys.revoke(key_id, revoked_at=datetime.now(tz=UTC))
        return {"revoked": True}
