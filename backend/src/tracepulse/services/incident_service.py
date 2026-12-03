"""Incident management and timeline service."""

from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.common.pagination import build_paginated_response, get_pagination_offset
from tracepulse.core.constants import IncidentStatus
from tracepulse.core.exceptions import NotFoundError
from tracepulse.repositories.incident_repo import IncidentRepository
from tracepulse.schemas.common import PaginatedResponse
from tracepulse.schemas.incident import (
    CreateIncidentRequest,
    IncidentResponse,
    UpdateIncidentRequest,
)


class IncidentService:
    def __init__(self, session: AsyncSession) -> None:
        self._incidents = IncidentRepository(session)

    async def list_incidents(
        self,
        organization_id: UUID,
        *,
        status: str | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> PaginatedResponse[IncidentResponse]:
        skip, take = get_pagination_offset(page, limit)
        rows, total = await self._incidents.list_for_org(
            organization_id,
            status=status,
            skip=skip,
            limit=take,
        )
        items = [IncidentResponse.model_validate(row) for row in rows]
        return build_paginated_response(items, total=total, page=page, limit=limit)

    async def get_incident(self, organization_id: UUID, incident_id: UUID) -> IncidentResponse:
        incident = await self._incidents.get_by_id(organization_id, incident_id)
        if incident is None:
            raise NotFoundError("Incident not found")
        return IncidentResponse.model_validate(incident)

    async def create_incident(
        self,
        organization_id: UUID,
        dto: CreateIncidentRequest,
    ) -> IncidentResponse:
        incident = await self._incidents.create(
            organization_id=organization_id,
            alert_rule_id=dto.alert_rule_id,
            title=dto.title.strip(),
            summary=dto.summary,
            service_name=dto.service_name,
            severity=dto.severity.value,
        )
        await self._incidents.add_event(
            incident_id=incident.id,
            event_type="CREATED",
            message=f"Incident opened with severity {dto.severity.value}",
        )
        loaded = await self._incidents.get_by_id(organization_id, incident.id)
        return IncidentResponse.model_validate(loaded)

    async def update_incident(
        self,
        organization_id: UUID,
        incident_id: UUID,
        dto: UpdateIncidentRequest,
    ) -> IncidentResponse:
        incident = await self._incidents.get_by_id(organization_id, incident_id)
        if incident is None:
            raise NotFoundError("Incident not found")

        if dto.status is not None and dto.status.value != incident.status:
            incident.status = dto.status.value
            if dto.status == IncidentStatus.RESOLVED:
                incident.resolved_at = datetime.now(tz=UTC)
            await self._incidents.add_event(
                incident_id=incident.id,
                event_type="STATUS_CHANGED",
                message=f"Incident status updated to {dto.status.value}",
            )

        if dto.severity is not None:
            incident.severity = dto.severity.value
        if dto.summary is not None:
            incident.summary = dto.summary
        if dto.root_cause_summary is not None:
            incident.root_cause_summary = dto.root_cause_summary

        loaded = await self._incidents.get_by_id(organization_id, incident.id)
        return IncidentResponse.model_validate(loaded)
