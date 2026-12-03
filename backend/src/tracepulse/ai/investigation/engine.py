"""Grounded AI root-cause investigation engine querying real observability data."""

import json
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.ai.providers.base import LLMProvider, LLMRequest
from tracepulse.incidents.correlator import collect_incident_context
from tracepulse.repositories.incident_repo import IncidentRepository
from tracepulse.repositories.telemetry_repo import TelemetryRepository


@dataclass(slots=True)
class InvestigationResult:
    answer_summary: str
    evidence_summary: str
    result_data: dict[str, Any]


class IncidentInvestigationEngine:
    """Investigates production incidents by querying logs, metrics, spans, and incidents."""

    def __init__(self, llm_provider: LLMProvider) -> None:
        self._llm = llm_provider

    async def investigate(
        self,
        *,
        question: str,
        organization_id: UUID,
        session: AsyncSession,
        service_name: str | None = None,
        incident_id: UUID | None = None,
    ) -> InvestigationResult:
        incident_repo = IncidentRepository(session)
        telemetry_repo = TelemetryRepository(session)

        resolved_service: str | None = (
            service_name.strip() if service_name and service_name.strip() else None
        )
        incident_context: dict[str, Any] | None = None
        if incident_id is not None:
            incident = await incident_repo.get_by_id(organization_id, incident_id)
            if incident is not None:
                if resolved_service is None:
                    resolved_service = incident.service_name
                incident_context = {
                    "id": str(incident.id),
                    "title": incident.title,
                    "status": incident.status,
                    "severity": incident.severity,
                    "service_name": incident.service_name,
                    "summary": incident.summary,
                }

        telemetry_context = await collect_incident_context(
            session,
            organization_id=organization_id,
            service_name=resolved_service,
        )
        services = await telemetry_repo.list_service_health(organization_id)
        if resolved_service is not None:
            services = [s for s in services if s.service_name == resolved_service]
        service_rows = [
            {
                "service": s.service_name,
                "status": s.status,
                "error_rate": s.error_rate,
                "p95_latency_ms": s.p95_latency_ms,
                "request_rate": s.request_rate,
            }
            for s in services
        ]

        evidence_payload = {
            "service": resolved_service,
            "incident": incident_context,
            "telemetry": telemetry_context,
            "services": service_rows,
        }

        evidence_summary = (
            f"Inspected {telemetry_context['error_log_count']} error logs, "
            f"{telemetry_context['error_span_count']} error spans, and "
            f"{len(service_rows)} service health snapshots."
        )

        if self._llm.provider_name == "none":
            answer_summary = self._build_grounded_summary(
                question=question,
                service_name=resolved_service,
                telemetry_context=telemetry_context,
                service_rows=service_rows,
                incident_context=incident_context,
            )
        else:
            evidence_json = json.dumps(evidence_payload, default=str)
            prompt = (
                f"Developer question: {question}\n\n"
                f"Observed telemetry evidence (JSON):\n{evidence_json}\n\n"
                "Provide a concise, factual root-cause analysis referencing only the observed "
                "services, error logs, spans, and metrics above. State clearly if telemetry "
                "data is empty."
            )
            llm_response = await self._llm.generate(
                LLMRequest(
                    prompt=prompt,
                    system_prompt=(
                        "You are TracePulse AI, an application observability and incident "
                        "intelligence investigator. Never fabricate metrics or stack traces."
                    ),
                    temperature=0.1,
                    max_tokens=1024,
                )
            )
            answer_summary = llm_response.content.strip() or evidence_summary

        columns = ["service", "status", "error_rate", "p95_latency_ms", "request_rate"]
        return InvestigationResult(
            answer_summary=answer_summary,
            evidence_summary=evidence_summary,
            result_data={
                "serviceName": resolved_service,
                "columns": columns,
                "rows": service_rows,
                "rowCount": len(service_rows),
                "sampleLogs": telemetry_context["sample_logs"],
                "sampleSpans": telemetry_context["sample_spans"],
            },
        )

    @staticmethod
    def _build_grounded_summary(
        *,
        question: str,
        service_name: str | None,
        telemetry_context: dict[str, Any],
        service_rows: list[dict[str, Any]],
        incident_context: dict[str, Any] | None,
    ) -> str:
        error_logs = telemetry_context.get("error_log_count", 0)
        error_spans = telemetry_context.get("error_span_count", 0)
        scope_label = f"service '{service_name}'" if service_name else "this organization"
        if not service_rows and error_logs == 0 and error_spans == 0:
            return (
                f"Investigation for '{question}': No telemetry error logs, error spans, or "
                f"service health snapshots were found for {scope_label} yet. Ingest "
                "telemetry logs, metrics, or traces to enable automated root-cause correlation."
            )
        top_error_service = max(
            service_rows,
            key=lambda row: float(row.get("error_rate", 0.0)),
            default=None,
        )
        parts = [
            f"Telemetry findings for '{question}': found {error_logs} error log(s) and "
            f"{error_spans} error span(s) in the last 60 minutes."
        ]
        if incident_context:
            parts.append(
                f"Linked incident '{incident_context['title']}' ({incident_context['severity']}, "
                f"status={incident_context['status']})."
            )
        if top_error_service:
            parts.append(
                f"Highest observed error rate is on service '{top_error_service['service']}' "
                f"({top_error_service['error_rate']}% errors, "
                f"p95={top_error_service['p95_latency_ms']}ms)."
            )
        return " ".join(parts)
