"""Alert rule management routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.auth import resolve_active_organization_id
from tracepulse.api.dependencies.db import get_db_session
from tracepulse.schemas.alert import (
    AlertRuleResponse,
    CreateAlertRuleRequest,
    UpdateAlertRuleRequest,
)
from tracepulse.services.alert_service import AlertService

router = APIRouter(prefix="/alerts", tags=["Alerts"])


@router.get("", response_model=list[AlertRuleResponse])
async def list_alert_rules(
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> list[AlertRuleResponse]:
    return await AlertService(session).list_rules(organization_id)


@router.post("", response_model=AlertRuleResponse, status_code=status.HTTP_201_CREATED)
async def create_alert_rule(
    dto: CreateAlertRuleRequest,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> AlertRuleResponse:
    return await AlertService(session).create_rule(organization_id, dto)


@router.patch("/{rule_id}", response_model=AlertRuleResponse)
async def update_alert_rule(
    rule_id: UUID,
    dto: UpdateAlertRuleRequest,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> AlertRuleResponse:
    return await AlertService(session).update_rule(organization_id, rule_id, dto)


@router.delete("/{rule_id}")
async def delete_alert_rule(
    rule_id: UUID,
    organization_id: UUID = Depends(resolve_active_organization_id),
    session: AsyncSession = Depends(get_db_session),
) -> dict[str, bool]:
    return await AlertService(session).delete_rule(organization_id, rule_id)
