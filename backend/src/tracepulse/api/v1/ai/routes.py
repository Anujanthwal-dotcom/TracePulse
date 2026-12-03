"""AI incident investigation routes."""

from uuid import UUID

from arq.connections import ArqRedis
from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.auth import get_current_user
from tracepulse.api.dependencies.db import get_arq_pool, get_db_session
from tracepulse.schemas.ai import (
    CreateInvestigationRequest,
    InvestigationRequestResponse,
    InvestigationSubmitResponse,
)
from tracepulse.schemas.auth import AuthenticatedUser
from tracepulse.schemas.common import PaginatedResponse
from tracepulse.services.investigation_service import InvestigationService

router = APIRouter(prefix="/ai", tags=["AI Investigation"])


@router.post(
    "/investigate",
    response_model=InvestigationSubmitResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
async def submit_investigation(
    dto: CreateInvestigationRequest,
    request: Request,
    user: AuthenticatedUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
    arq_pool: ArqRedis | None = Depends(get_arq_pool),
) -> InvestigationSubmitResponse:
    correlation_id = getattr(request.state, "correlation_id", None)
    return await InvestigationService(session, arq_pool=arq_pool).submit_investigation(
        user,
        dto,
        correlation_id=correlation_id,
    )


@router.get("/requests", response_model=PaginatedResponse[InvestigationRequestResponse])
async def list_investigations(
    organization_id: UUID | None = Query(default=None, alias="organizationId"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    user: AuthenticatedUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> PaginatedResponse[InvestigationRequestResponse]:
    return await InvestigationService(session).list_requests(
        user,
        organization_id=organization_id,
        page=page,
        limit=limit,
    )


@router.get("/requests/{request_id}", response_model=InvestigationRequestResponse)
async def get_investigation(
    request_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> InvestigationRequestResponse:
    return await InvestigationService(session).get_request(user, request_id)
