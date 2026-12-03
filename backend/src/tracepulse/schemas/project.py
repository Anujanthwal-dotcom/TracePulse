"""Pydantic schemas for TracePulse projects."""

from datetime import datetime
from uuid import UUID

from pydantic import Field

from tracepulse.schemas.common import CamelSchema


class CreateProjectRequest(CamelSchema):
    name: str = Field(min_length=2, max_length=160)
    slug: str | None = Field(default=None, max_length=160)
    description: str | None = Field(default=None, max_length=1000)


class UpdateProjectRequest(CamelSchema):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=1000)


class ProjectResponse(CamelSchema):
    id: UUID
    organization_id: UUID
    name: str
    slug: str
    description: str | None
    created_at: datetime
    updated_at: datetime
