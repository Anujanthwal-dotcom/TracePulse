"""Telemetry batch processing pipeline used by API ingestion and ARQ workers."""

from dataclasses import dataclass
from typing import Any
from uuid import UUID

from tracepulse.models.telemetry import LogRecord, MetricSample, TraceSpan
from tracepulse.schemas.telemetry import TelemetryIngestRequest
from tracepulse.telemetry.aggregation.aggregator import compute_service_latency_rollups
from tracepulse.telemetry.enrichment.enricher import enrich_log_record, enrich_trace_span
from tracepulse.telemetry.normalization.normalizer import (
    normalize_log_record,
    normalize_metric_sample,
    normalize_trace_span,
)


@dataclass(slots=True)
class ProcessedTelemetryBatch:
    logs: list[LogRecord]
    metrics: list[MetricSample]
    spans: list[TraceSpan]
    service_rollups: list[dict[str, Any]]


class TelemetryBatchProcessor:
    """Normalizes, enriches, and aggregates incoming OpenTelemetry batches."""

    def process(
        self,
        request: TelemetryIngestRequest,
        *,
        organization_id: UUID,
        application_id: UUID | None = None,
    ) -> ProcessedTelemetryBatch:
        default_service = (request.service_name or "unknown-service").strip()
        default_env = request.environment.strip().lower() or "production"

        logs = [
            enrich_log_record(
                normalize_log_record(
                    item,
                    organization_id=organization_id,
                    application_id=application_id,
                    default_service=default_service,
                    default_environment=default_env,
                )
            )
            for item in request.logs
        ]

        metrics = [
            normalize_metric_sample(
                item,
                organization_id=organization_id,
                application_id=application_id,
                default_service=default_service,
                default_environment=default_env,
            )
            for item in request.metrics
        ]

        spans = [
            enrich_trace_span(
                normalize_trace_span(
                    item,
                    organization_id=organization_id,
                    application_id=application_id,
                    default_service=default_service,
                )
            )
            for item in request.spans
        ]

        rollups = compute_service_latency_rollups(
            [
                {
                    "service_name": span.service_name,
                    "status_code": span.status_code,
                    "duration_ms": span.duration_ms,
                }
                for span in spans
            ]
        )

        return ProcessedTelemetryBatch(
            logs=logs,
            metrics=metrics,
            spans=spans,
            service_rollups=rollups,
        )
