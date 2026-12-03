"""Repository for alert rules."""

from uuid import UUID

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.models.incident import AlertRule


class AlertRuleRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_for_org(self, organization_id: UUID) -> list[AlertRule]:
        stmt = (
            select(AlertRule)
            .where(AlertRule.organization_id == organization_id)
            .order_by(AlertRule.created_at.desc())
        )
        return list((await self._session.execute(stmt)).scalars().all())

    async def get_by_id(self, organization_id: UUID, rule_id: UUID) -> AlertRule | None:
        stmt = select(AlertRule).where(
            AlertRule.id == rule_id,
            AlertRule.organization_id == organization_id,
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()

    async def create(
        self,
        *,
        organization_id: UUID,
        application_id: UUID | None,
        name: str,
        description: str | None,
        metric_name: str,
        condition_operator: str,
        threshold: float,
        window_minutes: int,
        severity: str,
        is_enabled: bool,
    ) -> AlertRule:
        rule = AlertRule(
            organization_id=organization_id,
            application_id=application_id,
            name=name,
            description=description,
            metric_name=metric_name,
            condition_operator=condition_operator,
            threshold=threshold,
            window_minutes=window_minutes,
            severity=severity,
            is_enabled=is_enabled,
        )
        self._session.add(rule)
        await self._session.flush()
        return rule

    async def delete_rule(self, organization_id: UUID, rule_id: UUID) -> None:
        stmt = delete(AlertRule).where(
            AlertRule.id == rule_id,
            AlertRule.organization_id == organization_id,
        )
        await self._session.execute(stmt)
