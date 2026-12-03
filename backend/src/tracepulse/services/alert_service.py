"""Alert rule management service."""

from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.core.exceptions import NotFoundError
from tracepulse.repositories.alert_repo import AlertRuleRepository
from tracepulse.schemas.alert import (
    AlertRuleResponse,
    CreateAlertRuleRequest,
    UpdateAlertRuleRequest,
)


class AlertService:
    def __init__(self, session: AsyncSession) -> None:
        self._alerts = AlertRuleRepository(session)

    async def list_rules(self, organization_id: UUID) -> list[AlertRuleResponse]:
        rows = await self._alerts.list_for_org(organization_id)
        return [AlertRuleResponse.model_validate(row) for row in rows]

    async def create_rule(
        self,
        organization_id: UUID,
        dto: CreateAlertRuleRequest,
    ) -> AlertRuleResponse:
        rule = await self._alerts.create(
            organization_id=organization_id,
            application_id=dto.application_id,
            name=dto.name.strip(),
            description=dto.description,
            metric_name=dto.metric_name.strip(),
            condition_operator=dto.condition_operator,
            threshold=dto.threshold,
            window_minutes=dto.window_minutes,
            severity=dto.severity.value,
            is_enabled=dto.is_enabled,
        )
        return AlertRuleResponse.model_validate(rule)

    async def update_rule(
        self,
        organization_id: UUID,
        rule_id: UUID,
        dto: UpdateAlertRuleRequest,
    ) -> AlertRuleResponse:
        rule = await self._alerts.get_by_id(organization_id, rule_id)
        if rule is None:
            raise NotFoundError("Alert rule not found")
        if dto.name is not None:
            rule.name = dto.name.strip()
        if dto.description is not None:
            rule.description = dto.description
        if dto.threshold is not None:
            rule.threshold = dto.threshold
        if dto.window_minutes is not None:
            rule.window_minutes = dto.window_minutes
        if dto.severity is not None:
            rule.severity = dto.severity.value
        if dto.is_enabled is not None:
            rule.is_enabled = dto.is_enabled
        return AlertRuleResponse.model_validate(rule)

    async def delete_rule(self, organization_id: UUID, rule_id: UUID) -> dict[str, bool]:
        rule = await self._alerts.get_by_id(organization_id, rule_id)
        if rule is None:
            raise NotFoundError("Alert rule not found")
        await self._alerts.delete_rule(organization_id, rule_id)
        return {"deleted": True}
