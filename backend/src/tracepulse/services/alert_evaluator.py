"""Automated alert rule evaluation engine creating incidents on threshold breaches."""

from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.core.constants import IncidentStatus
from tracepulse.models.incident import AlertRule, Incident
from tracepulse.models.telemetry import ServiceHealthSnapshot
from tracepulse.repositories.alert_repo import AlertRuleRepository
from tracepulse.repositories.application_repo import ApplicationRepository
from tracepulse.repositories.incident_repo import IncidentRepository
from tracepulse.repositories.telemetry_repo import TelemetryRepository

_SERVICE_METRIC_ALIASES: dict[str, str] = {
    "error_rate": "error_rate",
    "p50_latency_ms": "p50_latency_ms",
    "p95_latency_ms": "p95_latency_ms",
    "p99_latency_ms": "p99_latency_ms",
    "request_rate": "request_rate",
}


def _matches_condition(value: float, operator: str, threshold: float) -> bool:
    if operator == "gt":
        return value > threshold
    if operator == "gte":
        return value >= threshold
    if operator == "lt":
        return value < threshold
    if operator == "lte":
        return value <= threshold
    if operator == "eq":
        return value == threshold
    return False


class AlertEvaluator:
    """Evaluates enabled organization alert rules against service health and metric samples."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session
        self._alerts = AlertRuleRepository(session)
        self._apps = ApplicationRepository(session)
        self._incidents = IncidentRepository(session)
        self._telemetry = TelemetryRepository(session)

    async def evaluate_for_organization(
        self,
        organization_id: UUID,
        *,
        now: datetime | None = None,
    ) -> list[Incident]:
        rules = [
            rule
            for rule in await self._alerts.list_for_org(organization_id)
            if rule.is_enabled
        ]
        if not rules:
            return []

        ref_now = now or datetime.now(tz=UTC)
        snapshots = await self._telemetry.list_service_health(organization_id)
        apps = await self._apps.list_for_org(organization_id)
        app_by_id = {app.id: app for app in apps}
        opened: list[Incident] = []

        for rule in rules:
            target_service: str | None = None
            if rule.application_id is not None and rule.application_id in app_by_id:
                target_service = app_by_id[rule.application_id].service_name

            breaches = await self._find_rule_breaches(
                rule,
                organization_id=organization_id,
                snapshots=snapshots,
                target_service=target_service,
                now=ref_now,
            )
            for service_name, observed_value in breaches:
                existing = await self._get_open_incident_for_rule(
                    organization_id=organization_id,
                    alert_rule_id=rule.id,
                    service_name=service_name,
                )
                if existing is not None:
                    continue

                incident = await self._incidents.create(
                    organization_id=organization_id,
                    alert_rule_id=rule.id,
                    title=f"{rule.name} ({service_name})",
                    summary=(
                        f"Alert rule '{rule.name}' triggered for '{service_name}': "
                        f"{rule.metric_name}={observed_value:.2f} "
                        f"({rule.condition_operator} {rule.threshold})."
                    ),
                    service_name=service_name,
                    severity=rule.severity,
                )
                await self._incidents.add_event(
                    incident_id=incident.id,
                    event_type="ALERT_TRIGGERED",
                    message=(
                        f"Threshold breached: {rule.metric_name}={observed_value:.2f} "
                        f"{rule.condition_operator} {rule.threshold}"
                    ),
                    metadata_json={
                        "alertRuleId": str(rule.id),
                        "metricName": rule.metric_name,
                        "observedValue": round(observed_value, 4),
                        "threshold": rule.threshold,
                    },
                )
                opened.append(incident)

        return opened

    async def _find_rule_breaches(
        self,
        rule: AlertRule,
        *,
        organization_id: UUID,
        snapshots: list[ServiceHealthSnapshot],
        target_service: str | None,
        now: datetime,
    ) -> list[tuple[str, float]]:
        metric_key = rule.metric_name.strip()
        snapshot_field = _SERVICE_METRIC_ALIASES.get(metric_key)
        if snapshot_field is not None:
            breaches: list[tuple[str, float]] = []
            for snap in snapshots:
                if target_service is not None and snap.service_name != target_service:
                    continue
                val = float(getattr(snap, snapshot_field))
                if _matches_condition(val, rule.condition_operator, rule.threshold):
                    breaches.append((snap.service_name, val))
            return breaches

        since = now - timedelta(minutes=max(1, rule.window_minutes))
        samples = await self._telemetry.query_metrics_since(
            organization_id,
            metric_name=metric_key,
            since=since,
            application_id=rule.application_id,
        )
        if not samples:
            return []

        values_by_service: dict[str, list[float]] = {}
        for sample in samples:
            if target_service is not None and sample.service_name != target_service:
                continue
            values_by_service.setdefault(sample.service_name, []).append(float(sample.value))

        metric_breaches: list[tuple[str, float]] = []
        for svc, vals in values_by_service.items():
            avg_val = sum(vals) / len(vals)
            if _matches_condition(avg_val, rule.condition_operator, rule.threshold):
                metric_breaches.append((svc, avg_val))
        return metric_breaches

    async def _get_open_incident_for_rule(
        self,
        *,
        organization_id: UUID,
        alert_rule_id: UUID,
        service_name: str,
    ) -> Incident | None:
        stmt = select(Incident).where(
            Incident.organization_id == organization_id,
            Incident.alert_rule_id == alert_rule_id,
            Incident.service_name == service_name,
            Incident.status != IncidentStatus.RESOLVED.value,
        )
        return (await self._session.execute(stmt)).scalar_one_or_none()
