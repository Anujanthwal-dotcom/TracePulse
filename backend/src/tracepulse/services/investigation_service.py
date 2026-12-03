"""AI root-cause investigation orchestration service."""

from uuid import UUID

from arq.connections import ArqRedis
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.common.pagination import build_paginated_response, get_pagination_offset
from tracepulse.core.exceptions import ForbiddenError, NotFoundError
from tracepulse.repositories.ai_repo import AiInvestigationRepository
from tracepulse.schemas.ai import (
    CreateInvestigationRequest,
    InvestigationRequestResponse,
    InvestigationSubmitResponse,
)
from tracepulse.schemas.auth import AuthenticatedUser
from tracepulse.schemas.common import PaginatedResponse


class InvestigationService:
    def __init__(
        self,
        session: AsyncSession,
        *,
        arq_pool: ArqRedis | None = None,
    ) -> None:
        self._repo = AiInvestigationRepository(session)
        self._arq_pool = arq_pool

    async def submit_investigation(
        self,
        user: AuthenticatedUser,
        dto: CreateInvestigationRequest,
        *,
        correlation_id: str | None = None,
    ) -> InvestigationSubmitResponse:
        organization_id = self._resolve_organization_id(user, dto.organization_id)
        question = dto.question.strip()

        req = await self._repo.create_request(
            organization_id=organization_id,
            user_id=user.id,
            incident_id=dto.incident_id,
            question=question,
            correlation_id=correlation_id,
        )
        await self._repo.create_processing_event(
            event_type="ai.investigation",
            payload_reference=f"ai-investigations/{req.id}",
            correlation_id=correlation_id,
        )

        job_id: str | None = None
        if self._arq_pool is not None:
            job = await self._arq_pool.enqueue_job(
                "run_ai_investigation",
                request_id=str(req.id),
                organization_id=str(organization_id),
                question=question,
                service_name=dto.service_name,
                incident_id=str(dto.incident_id) if dto.incident_id else None,
                correlation_id=correlation_id,
            )
            if job is not None:
                job_id = job.job_id

        return InvestigationSubmitResponse(
            request=InvestigationRequestResponse.model_validate(req),
            job_id=job_id,
        )

    async def list_requests(
        self,
        user: AuthenticatedUser,
        *,
        organization_id: UUID | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> PaginatedResponse[InvestigationRequestResponse]:
        user_org_ids = [m.organization_id for m in user.memberships]
        if organization_id is not None:
            if organization_id not in user_org_ids:
                raise ForbiddenError("You do not have access to this organization")
            target_org_ids = [organization_id]
        else:
            target_org_ids = user_org_ids

        skip, take = get_pagination_offset(page, limit)
        rows, total = await self._repo.list_for_orgs(target_org_ids, skip=skip, limit=take)
        items = [InvestigationRequestResponse.model_validate(row) for row in rows]
        return build_paginated_response(items, total=total, page=page, limit=limit)

    async def get_request(
        self,
        user: AuthenticatedUser,
        request_id: UUID,
    ) -> InvestigationRequestResponse:
        req = await self._repo.get_by_id(request_id)
        if req is None:
            raise NotFoundError(f"AI investigation request '{request_id}' not found")
        if not any(m.organization_id == req.organization_id for m in user.memberships):
            raise ForbiddenError("You do not have access to this AI investigation request")
        return InvestigationRequestResponse.model_validate(req)

    @staticmethod
    def _resolve_organization_id(
        user: AuthenticatedUser,
        requested_org_id: UUID | None,
    ) -> UUID:
        if requested_org_id is not None:
            if not any(m.organization_id == requested_org_id for m in user.memberships):
                raise ForbiddenError("You do not belong to the requested organization")
            return requested_org_id
        if not user.memberships:
            raise ForbiddenError("User does not belong to any organization")
        return user.memberships[0].organization_id
