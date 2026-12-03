"""Repository for AI investigation requests and processing events."""

from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.core.constants import InvestigationStatus, ProcessingStatus
from tracepulse.models.ai import AiInvestigationRequest, ProcessingEvent


class AiInvestigationRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create_request(
        self,
        *,
        organization_id: UUID,
        user_id: UUID,
        incident_id: UUID | None,
        question: str,
        correlation_id: str | None,
    ) -> AiInvestigationRequest:
        request = AiInvestigationRequest(
            organization_id=organization_id,
            user_id=user_id,
            incident_id=incident_id,
            question=question,
            status=InvestigationStatus.PENDING.value,
            correlation_id=correlation_id,
        )
        self._session.add(request)
        await self._session.flush()
        return request

    async def create_processing_event(
        self,
        *,
        event_type: str,
        payload_reference: str,
        correlation_id: str | None,
    ) -> ProcessingEvent:
        event = ProcessingEvent(
            event_type=event_type,
            status=ProcessingStatus.PENDING.value,
            payload_reference=payload_reference,
            correlation_id=correlation_id,
        )
        self._session.add(event)
        await self._session.flush()
        return event

    async def list_for_orgs(
        self,
        organization_ids: list[UUID],
        *,
        skip: int = 0,
        limit: int = 20,
    ) -> tuple[list[AiInvestigationRequest], int]:
        if not organization_ids:
            return [], 0
        filters = [AiInvestigationRequest.organization_id.in_(organization_ids)]
        total_stmt = select(func.count(AiInvestigationRequest.id)).where(*filters)
        total = int((await self._session.execute(total_stmt)).scalar_one())

        rows_stmt = (
            select(AiInvestigationRequest)
            .where(*filters)
            .order_by(AiInvestigationRequest.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        rows = list((await self._session.execute(rows_stmt)).scalars().all())
        return rows, total

    async def get_by_id(self, request_id: UUID) -> AiInvestigationRequest | None:
        stmt = select(AiInvestigationRequest).where(AiInvestigationRequest.id == request_id)
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def mark_processing(self, request_id: UUID) -> None:
        stmt = (
            update(AiInvestigationRequest)
            .where(AiInvestigationRequest.id == request_id)
            .values(status=InvestigationStatus.PROCESSING.value)
        )
        await self._session.execute(stmt)

    async def mark_succeeded(
        self,
        request_id: UUID,
        *,
        answer_summary: str,
        evidence_summary: str | None,
        result_data: dict[str, Any] | None,
        completed_at: datetime,
    ) -> None:
        stmt = (
            update(AiInvestigationRequest)
            .where(AiInvestigationRequest.id == request_id)
            .values(
                status=InvestigationStatus.SUCCEEDED.value,
                answer_summary=answer_summary,
                evidence_summary=evidence_summary,
                result_data=result_data,
                error_message=None,
                completed_at=completed_at,
            )
        )
        await self._session.execute(stmt)

    async def mark_failed(
        self,
        request_id: UUID,
        *,
        error_message: str,
        completed_at: datetime,
    ) -> None:
        stmt = (
            update(AiInvestigationRequest)
            .where(AiInvestigationRequest.id == request_id)
            .values(
                status=InvestigationStatus.FAILED.value,
                error_message=error_message,
                completed_at=completed_at,
            )
        )
        await self._session.execute(stmt)
