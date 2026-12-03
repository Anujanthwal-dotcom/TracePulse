"""Repository for incidents and incident timeline events."""

from typing import Any
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from tracepulse.core.constants import IncidentStatus
from tracepulse.models.incident import Incident, IncidentEvent


class IncidentRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_for_org(
        self,
        organization_id: UUID,
        *,
        status: str | None = None,
        skip: int = 0,
        limit: int = 50,
    ) -> tuple[list[Incident], int]:
        filters = [Incident.organization_id == organization_id]
        if status:
            filters.append(Incident.status == status)

        total_stmt = select(func.count(Incident.id)).where(*filters)
        total = int((await self._session.execute(total_stmt)).scalar_one())

        stmt = (
            select(Incident)
            .where(*filters)
            .options(selectinload(Incident.events))
            .order_by(Incident.started_at.desc())
            .offset(skip)
            .limit(limit)
        )
        rows = list((await self._session.execute(stmt)).scalars().all())
        return rows, total

    async def count_open(self, organization_id: UUID) -> int:
        stmt = select(func.count(Incident.id)).where(
            Incident.organization_id == organization_id,
            Incident.status != IncidentStatus.RESOLVED.value,
        )
        return int((await self._session.execute(stmt)).scalar_one())

    async def get_by_id(self, organization_id: UUID, incident_id: UUID) -> Incident | None:
        stmt = (
            select(Incident)
            .where(Incident.id == incident_id, Incident.organization_id == organization_id)
            .options(selectinload(Incident.events))
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def create(
        self,
        *,
        organization_id: UUID,
        alert_rule_id: UUID | None,
        title: str,
        summary: str | None,
        service_name: str | None,
        severity: str,
    ) -> Incident:
        incident = Incident(
            organization_id=organization_id,
            alert_rule_id=alert_rule_id,
            title=title,
            summary=summary,
            service_name=service_name,
            severity=severity,
            status=IncidentStatus.OPEN.value,
        )
        self._session.add(incident)
        await self._session.flush()
        return incident

    async def add_event(
        self,
        *,
        incident_id: UUID,
        event_type: str,
        message: str,
        metadata_json: dict[str, Any] | None = None,
    ) -> IncidentEvent:
        event = IncidentEvent(
            incident_id=incident_id,
            event_type=event_type,
            message=message,
            metadata_json=metadata_json,
        )
        self._session.add(event)
        await self._session.flush()
        return event
