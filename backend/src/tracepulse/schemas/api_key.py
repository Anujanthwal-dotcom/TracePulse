"""Pydantic schemas for telemetry ingestion API keys."""

from datetime import datetime
from uuid import UUID

from pydantic import Field

from tracepulse.schemas.common import CamelSchema


class CreateApiKeyRequest(CamelSchema):
    application_id: UUID
    name: str = Field(min_length=2, max_length=120)


class ApiKeyResponse(CamelSchema):
    id: UUID
    organization_id: UUID
    application_id: UUID
    name: str
    key_prefix: str
    is_active: bool
    last_used_at: datetime | None
    revoked_at: datetime | None
    created_at: datetime


class ApiKeyCreatedResponse(ApiKeyResponse):
    raw_key: str
