"""API key management routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.auth import resolve_active_organization_id
from tracepulse.api.dependencies.db import get_db_session
from tracepulse.schemas.api_key import (
    ApiKeyCreatedResponse,
    ApiKeyResponse,
    CreateApiKeyRequest,
)
from tracepulse.services.api_key_service import ApiKeyService

router = APIRouter(prefix="/api-keys", tags=["API Keys"])


@router.get("", response_model=list[ApiKeyResponse])
async def list_api_keys(
    application_id: UUID | None = Query(default=None, alias="applicationId"),
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> list[ApiKeyResponse]:
    return await ApiKeyService(session).list_keys(organization_id, application_id=application_id)


@router.post("", response_model=ApiKeyCreatedResponse, status_code=status.HTTP_201_CREATED)
async def create_api_key(
    dto: CreateApiKeyRequest,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> ApiKeyCreatedResponse:
    return await ApiKeyService(session).create_key(organization_id, dto)


@router.delete("/{key_id}")
async def revoke_api_key(
    key_id: UUID,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> dict[str, bool]:
    return await ApiKeyService(session).revoke_key(organization_id, key_id)
