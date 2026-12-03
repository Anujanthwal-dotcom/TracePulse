"""Pydantic schemas for monitored applications."""

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import Field

from tracepulse.schemas.common import CamelSchema


class CreateApplicationRequest(CamelSchema):
    project_id: UUID
    name: str = Field(min_length=2, max_length=160)
    slug: str | None = Field(default=None, max_length=160)
    environment: str = Field(default="production", min_length=1, max_length=64)
    service_name: str = Field(min_length=1, max_length=160)
    language: str | None = Field(default=None, max_length=64)
    metadata: dict[str, Any] | None = None


class ApplicationResponse(CamelSchema):
    id: UUID
    organization_id: UUID
    project_id: UUID
    name: str
    slug: str
    environment: str
    service_name: str
    language: str | None
    metadata_json: dict[str, Any] | None = None
    created_at: datetime
    updated_at: datetime
