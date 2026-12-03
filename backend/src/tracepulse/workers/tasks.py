"""ARQ background task definitions and queue dispatch helpers."""

from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

import polars as pl
from arq.connections import ArqRedis, RedisSettings, create_pool
from sqlalchemy import select, update

from tracepulse.ai.investigation.engine import IncidentInvestigationEngine
from tracepulse.ai.providers.base import LLMProvider
from tracepulse.common.storage import ObjectStorageProtocol
from tracepulse.config.logging import get_logger, log_context
from tracepulse.core.constants import ProcessingStatus
from tracepulse.database.session import PostgresClient
from tracepulse.models.telemetry import ServiceHealthSnapshot, TelemetryBatch
from tracepulse.repositories.ai_repo import AiInvestigationRepository
from tracepulse.repositories.telemetry_repo import TelemetryRepository
from tracepulse.services.alert_evaluator import AlertEvaluator
from tracepulse.telemetry.aggregation.aggregator import compute_service_latency_rollups
from tracepulse.telemetry.ingestion.parser import parse_telemetry_payload
from tracepulse.telemetry.processing.processor import (
    ProcessedTelemetryBatch,
    TelemetryBatchProcessor,
)

logger = get_logger(__name__)


async def create_arq_pool(redis_dsn: str, *, queue_name: str) -> ArqRedis:
    """Create an ARQ Redis pool from a Redis DSN."""
    redis_settings = RedisSettings.from_dsn(redis_dsn)
    return await create_pool(redis_settings, default_queue_name=queue_name)


def _archive_processed_parquet(
    storage: ObjectStorageProtocol | None,
    *,
    organization_id: UUID,
    batch_id: str,
    processed: ProcessedTelemetryBatch,
) -> str | None:
    """Write normalized batch rows as Parquet to MinIO processed_bucket when available."""
    if storage is None:
        return None

    rows: list[dict[str, Any]] = []
    for span in processed.spans:
        rows.append(
            {
                "signal": "span",
                "service_name": span.service_name,
                "name": span.operation_name,
                "status_or_severity": span.status_code,
                "value": float(span.duration_ms),
                "trace_id": span.trace_id,
                "timestamp": span.start_time.isoformat(),
            }
        )
    for metric in processed.metrics:
        rows.append(
            {
                "signal": "metric",
                "service_name": metric.service_name,
                "name": metric.name,
                "status_or_severity": metric.metric_type,
                "value": float(metric.value),
                "trace_id": None,
                "timestamp": metric.timestamp.isoformat(),
            }
        )
    for log in processed.logs:
        rows.append(
            {
                "signal": "log",
                "service_name": log.service_name,
                "name": log.body[:200],
                "status_or_severity": log.severity,
                "value": 0.0,
                "trace_id": log.trace_id,
                "timestamp": log.timestamp.isoformat(),
            }
        )
    if not rows:
        return None

    object_key = f"processed/{organization_id}/{batch_id}.parquet"
    try:
        storage.ensure_bucket(storage.processed_bucket)
        storage.upload_parquet(object_key, pl.DataFrame(rows), bucket=storage.processed_bucket)
        return object_key
    except Exception as exc:
        logger.warning(
            "Unable to archive processed Parquet batch to MinIO",
            extra={"batch_id": batch_id, "error": str(exc)},
        )
        return None


async def process_telemetry_batch(
    ctx: dict[str, Any],
    *,
    batch_id: str,
    organization_id: str,
    application_id: str | None = None,
    raw_object_key: str | None = None,
    payload: dict[str, Any] | None = None,
    correlation_id: str | None = None,
) -> dict[str, Any]:
    """Process an ingested OpenTelemetry batch asynchronously in the Python worker."""
    postgres: PostgresClient = ctx["postgres"]
    storage: ObjectStorageProtocol = ctx["storage"]
    processor: TelemetryBatchProcessor = ctx["telemetry_processor"]

    batch_uuid = UUID(batch_id)
    org_uuid = UUID(organization_id)
    app_uuid = UUID(application_id) if application_id else None

    with log_context(correlation_id=correlation_id, job_id=batch_id):
        logger.info("Processing telemetry batch", extra={"batch_id": batch_id})

        async with postgres.async_session_scope() as session:
            await session.execute(
                update(TelemetryBatch)
                .where(TelemetryBatch.id == batch_uuid)
                .values(status=ProcessingStatus.PROCESSING.value)
            )

        try:
            raw_data = payload
            if raw_data is None and raw_object_key:
                loaded = storage.download_json(raw_object_key, bucket=storage.raw_bucket)
                if not isinstance(loaded, dict):
                    raise ValueError("Stored raw telemetry payload must be a JSON object")
                raw_data = loaded
            if raw_data is None:
                raise ValueError("Telemetry batch task has neither payload nor raw_object_key")

            ingest_req = parse_telemetry_payload(raw_data)
            processed = processor.process(
                ingest_req,
                organization_id=org_uuid,
                application_id=app_uuid,
            )

            processed_key = _archive_processed_parquet(
                storage,
                organization_id=org_uuid,
                batch_id=batch_id,
                processed=processed,
            )
            svc_env = ingest_req.environment.lower()
            now_utc = datetime.now(tz=UTC)

            async with postgres.async_session_scope() as session:
                repo = TelemetryRepository(session)
                if processed.logs:
                    await repo.add_logs(processed.logs)
                if processed.metrics:
                    await repo.add_metrics(processed.metrics)
                if processed.spans:
                    await repo.add_spans(processed.spans)

                affected_services = sorted({span.service_name for span in processed.spans})
                window_rollups = processed.service_rollups
                if affected_services:
                    window_spans = await repo.query_spans_since(
                        org_uuid,
                        service_names=affected_services,
                        since=now_utc - timedelta(minutes=60),
                    )
                    if window_spans:
                        window_rollups = compute_service_latency_rollups(
                            [
                                {
                                    "service_name": span.service_name,
                                    "status_code": span.status_code,
                                    "duration_ms": span.duration_ms,
                                }
                                for span in window_spans
                            ]
                        )

                for rollup in window_rollups:
                    svc_name = str(rollup["service_name"])
                    existing_snapshot = (
                        await session.execute(
                            select(ServiceHealthSnapshot).where(
                                ServiceHealthSnapshot.organization_id == org_uuid,
                                ServiceHealthSnapshot.service_name == svc_name,
                                ServiceHealthSnapshot.environment == svc_env,
                            )
                        )
                    ).scalar_one_or_none()
                    error_rate = float(rollup["error_rate"])
                    status_label = "degraded" if error_rate >= 5.0 else "healthy"
                    if existing_snapshot is not None:
                        existing_snapshot.request_rate = float(rollup["span_count"])
                        existing_snapshot.error_rate = error_rate
                        existing_snapshot.p50_latency_ms = float(rollup["p50_latency_ms"])
                        existing_snapshot.p95_latency_ms = float(rollup["p95_latency_ms"])
                        existing_snapshot.p99_latency_ms = float(rollup["p99_latency_ms"])
                        existing_snapshot.status = status_label
                    else:
                        session.add(
                            ServiceHealthSnapshot(
                                organization_id=org_uuid,
                                service_name=svc_name,
                                environment=svc_env,
                                request_rate=float(rollup["span_count"]),
                                error_rate=error_rate,
                                p50_latency_ms=float(rollup["p50_latency_ms"]),
                                p95_latency_ms=float(rollup["p95_latency_ms"]),
                                p99_latency_ms=float(rollup["p99_latency_ms"]),
                                status=status_label,
                            )
                        )

                await session.flush()
                await AlertEvaluator(session).evaluate_for_organization(org_uuid, now=now_utc)

                await session.execute(
                    update(TelemetryBatch)
                    .where(TelemetryBatch.id == batch_uuid)
                    .values(
                        status=ProcessingStatus.SUCCEEDED.value,
                        processed_object_key=processed_key,
                        processed_at=now_utc,
                        error_message=None,
                    )
                )

            return {
                "batch_id": batch_id,
                "logs": len(processed.logs),
                "metrics": len(processed.metrics),
                "spans": len(processed.spans),
            }
        except Exception as exc:
            async with postgres.async_session_scope() as err_session:
                await err_session.execute(
                    update(TelemetryBatch)
                    .where(TelemetryBatch.id == batch_uuid)
                    .values(
                        status=ProcessingStatus.FAILED.value,
                        error_message=str(exc)[:1000],
                        processed_at=datetime.now(tz=UTC),
                    )
                )
            raise


async def run_ai_investigation(
    ctx: dict[str, Any],
    *,
    request_id: str,
    organization_id: str,
    question: str,
    service_name: str | None = None,
    incident_id: str | None = None,
    correlation_id: str | None = None,
) -> dict[str, Any]:
    """Execute an asynchronous grounded AI root-cause investigation."""
    postgres: PostgresClient = ctx["postgres"]
    llm_provider: LLMProvider = ctx["llm_provider"]
    engine = IncidentInvestigationEngine(llm_provider)

    req_uuid = UUID(request_id)
    org_uuid = UUID(organization_id)
    inc_uuid = UUID(incident_id) if incident_id else None

    with log_context(correlation_id=correlation_id, job_id=request_id):
        logger.info("Starting AI investigation job", extra={"request_id": request_id})

        async with postgres.async_session_scope() as session:
            ai_repo = AiInvestigationRepository(session)
            await ai_repo.mark_processing(req_uuid)

        try:
            async with postgres.async_session_scope() as session:
                ai_repo = AiInvestigationRepository(session)
                result = await engine.investigate(
                    question=question,
                    organization_id=org_uuid,
                    session=session,
                    service_name=service_name,
                    incident_id=inc_uuid,
                )
                await ai_repo.mark_succeeded(
                    req_uuid,
                    answer_summary=result.answer_summary,
                    evidence_summary=result.evidence_summary,
                    result_data=result.result_data,
                    completed_at=datetime.now(tz=UTC),
                )
            return {"request_id": request_id, "status": "SUCCEEDED"}
        except Exception as exc:
            async with postgres.async_session_scope() as err_session:
                ai_repo = AiInvestigationRepository(err_session)
                await ai_repo.mark_failed(
                    req_uuid,
                    error_message=str(exc)[:1000],
                    completed_at=datetime.now(tz=UTC),
                )
            raise
