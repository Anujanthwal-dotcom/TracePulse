"""Pydantic schemas for incident management and timelines."""

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import Field

from tracepulse.core.constants import AlertSeverity, IncidentStatus
from tracepulse.schemas.common import CamelSchema


class CreateIncidentRequest(CamelSchema):
    title: str = Field(min_length=3, max_length=240)
    summary: str | None = Field(default=None, max_length=4000)
    service_name: str | None = Field(default=None, max_length=160)
    severity: AlertSeverity = AlertSeverity.HIGH
    alert_rule_id: UUID | None = None


class UpdateIncidentRequest(CamelSchema):
    status: IncidentStatus | None = None
    severity: AlertSeverity | None = None
    summary: str | None = Field(default=None, max_length=4000)
    root_cause_summary: str | None = Field(default=None, max_length=4000)


class IncidentEventResponse(CamelSchema):
    id: UUID
    incident_id: UUID
    event_type: str
    message: str
    metadata_json: dict[str, Any] | None = None
    created_at: datetime


class IncidentResponse(CamelSchema):
    id: UUID
    organization_id: UUID
    alert_rule_id: UUID | None
    title: str
    summary: str | None
    service_name: str | None
    severity: str
    status: str
    root_cause_summary: str | None
    started_at: datetime
    resolved_at: datetime | None
    created_at: datetime
    updated_at: datetime
    events: list[IncidentEventResponse] = Field(default_factory=list)
