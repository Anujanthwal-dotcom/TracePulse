"""Pydantic schemas for AI root-cause investigation requests."""

from datetime import datetime
from typing import Any, Self
from uuid import UUID

from pydantic import Field, model_validator

from tracepulse.core.constants import InvestigationStatus
from tracepulse.schemas.common import CamelSchema


class CreateInvestigationRequest(CamelSchema):
    question: str = Field(min_length=5, max_length=2000)
    service_name: str | None = Field(default=None, min_length=1, max_length=160)
    organization_id: UUID | None = None
    incident_id: UUID | None = None

    @model_validator(mode="after")
    def validate_scope(self) -> Self:
        cleaned_service = self.service_name.strip() if self.service_name else None
        if not cleaned_service and self.incident_id is None:
            raise ValueError("Select a service or incident to investigate")
        self.service_name = cleaned_service
        return self


class InvestigationRequestResponse(CamelSchema):
    id: UUID
    organization_id: UUID
    user_id: UUID
    incident_id: UUID | None
    question: str
    status: InvestigationStatus | str
    correlation_id: str | None
    answer_summary: str | None
    evidence_summary: str | None
    result_data: dict[str, Any] | None = None
    error_message: str | None
    created_at: datetime
    updated_at: datetime
    completed_at: datetime | None


class InvestigationSubmitResponse(CamelSchema):
    request: InvestigationRequestResponse
    job_id: str | None = None
