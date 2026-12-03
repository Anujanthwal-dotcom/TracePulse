"""Pydantic schemas for alert rules."""

from datetime import datetime
from uuid import UUID

from pydantic import Field

from tracepulse.core.constants import AlertSeverity
from tracepulse.schemas.common import CamelSchema


class CreateAlertRuleRequest(CamelSchema):
    application_id: UUID | None = None
    name: str = Field(min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=1000)
    metric_name: str = Field(min_length=1, max_length=160)
    condition_operator: str = Field(default="gt", pattern="^(gt|gte|lt|lte|eq)$")
    threshold: float
    window_minutes: int = Field(default=5, ge=1, le=1440)
    severity: AlertSeverity = AlertSeverity.HIGH
    is_enabled: bool = True


class UpdateAlertRuleRequest(CamelSchema):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=1000)
    threshold: float | None = None
    window_minutes: int | None = Field(default=None, ge=1, le=1440)
    severity: AlertSeverity | None = None
    is_enabled: bool | None = None


class AlertRuleResponse(CamelSchema):
    id: UUID
    organization_id: UUID
    application_id: UUID | None
    name: str
    description: str | None
    metric_name: str
    condition_operator: str
    threshold: float
    window_minutes: int
    severity: str
    is_enabled: bool
    created_at: datetime
    updated_at: datetime
