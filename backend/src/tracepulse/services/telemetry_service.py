"""Telemetry ingestion and query service."""

from datetime import UTC, datetime
from uuid import UUID

from arq.connections import ArqRedis
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.common.pagination import build_paginated_response, get_pagination_offset
from tracepulse.common.storage import ObjectStorageProtocol
from tracepulse.config.logging import get_logger
from tracepulse.core.constants import TelemetryType
from tracepulse.core.exceptions import NotFoundError
from tracepulse.repositories.telemetry_repo import TelemetryRepository
from tracepulse.schemas.common import PaginatedResponse
from tracepulse.schemas.telemetry import (
    LogRecordResponse,
    MetricSampleResponse,
    TelemetryIngestRequest,
    TelemetryIngestResponse,
    TraceSpanResponse,
    TraceSummaryResponse,
)

logger = get_logger(__name__)


class TelemetryService:
    def __init__(
        self,
        session: AsyncSession,
        *,
        storage: ObjectStorageProtocol | None = None,
        arq_pool: ArqRedis | None = None,
    ) -> None:
        self._repo = TelemetryRepository(session)
        self._storage = storage
        self._arq_pool = arq_pool

    async def ingest(
        self,
        organization_id: UUID,
        dto: TelemetryIngestRequest,
        *,
        application_id: UUID | None = None,
        correlation_id: str | None = None,
    ) -> TelemetryIngestResponse:
        resolved_app_id = application_id or dto.application_id
        batch_ids: list[UUID] = []
        counts = {
            TelemetryType.LOGS: len(dto.logs),
            TelemetryType.METRICS: len(dto.metrics),
            TelemetryType.TRACES: len(dto.spans),
        }

        primary_type = (
            TelemetryType.TRACES
            if dto.spans
            else TelemetryType.METRICS
            if dto.metrics
            else TelemetryType.LOGS
        )
        total_records = len(dto.logs) + len(dto.metrics) + len(dto.spans)

        now = datetime.now(tz=UTC)
        raw_key: str | None = None
        if self._storage is not None and total_records > 0:
            raw_key = (
                f"telemetry/{organization_id}/{now.year:04d}/{now.month:02d}/"
                f"{now.strftime('%Y%m%dT%H%M%S%f')}.json"
            )
            try:
                self._storage.ensure_bucket(self._storage.raw_bucket)
                self._storage.upload_json(
                    raw_key,
                    dto.model_dump(mode="json"),
                    bucket=self._storage.raw_bucket,
                )
            except Exception as exc:
                logger.warning(
                    "Unable to store raw telemetry payload in MinIO; proceeding with inline queue",
                    extra={"error": str(exc)},
                )
                raw_key = None

        batch = await self._repo.create_batch(
            organization_id=organization_id,
            application_id=resolved_app_id,
            telemetry_type=primary_type.value,
            record_count=total_records,
            raw_object_key=raw_key,
        )
        batch_ids.append(batch.id)

        if self._arq_pool is not None and total_records > 0:
            await self._arq_pool.enqueue_job(
                "process_telemetry_batch",
                batch_id=str(batch.id),
                organization_id=str(organization_id),
                application_id=str(resolved_app_id) if resolved_app_id else None,
                raw_object_key=raw_key,
                payload=None if raw_key else dto.model_dump(mode="json"),
                correlation_id=correlation_id,
            )

        return TelemetryIngestResponse(
            batch_ids=batch_ids,
            accepted_counts=counts,
            status="accepted",
        )

    async def query_logs(
        self,
        organization_id: UUID,
        *,
        service_name: str | None = None,
        severity: str | None = None,
        search: str | None = None,
        trace_id: str | None = None,
        start_time: datetime | None = None,
        end_time: datetime | None = None,
        page: int = 1,
        limit: int = 50,
    ) -> PaginatedResponse[LogRecordResponse]:
        skip, take = get_pagination_offset(page, limit)
        rows, total = await self._repo.query_logs(
            organization_id,
            service_name=service_name,
            severity=severity,
            search=search,
            trace_id=trace_id,
            start_time=start_time,
            end_time=end_time,
            skip=skip,
            limit=take,
        )
        items = [LogRecordResponse.model_validate(row) for row in rows]
        return build_paginated_response(items, total=total, page=page, limit=limit)

    async def query_metrics(
        self,
        organization_id: UUID,
        *,
        service_name: str | None = None,
        name: str | None = None,
        start_time: datetime | None = None,
        end_time: datetime | None = None,
        page: int = 1,
        limit: int = 100,
    ) -> PaginatedResponse[MetricSampleResponse]:
        skip, take = get_pagination_offset(page, limit)
        rows, total = await self._repo.query_metrics(
            organization_id,
            service_name=service_name,
            name=name,
            start_time=start_time,
            end_time=end_time,
            skip=skip,
            limit=take,
        )
        items = [MetricSampleResponse.model_validate(row) for row in rows]
        return build_paginated_response(items, total=total, page=page, limit=limit)

    async def list_traces(
        self,
        organization_id: UUID,
        *,
        service_name: str | None = None,
        status_code: str | None = None,
        page: int = 1,
        limit: int = 50,
    ) -> PaginatedResponse[TraceSummaryResponse]:
        skip, take = get_pagination_offset(page, limit)
        spans, total = await self._repo.query_spans(
            organization_id,
            service_name=service_name,
            status_code=status_code,
            skip=skip,
            limit=take,
        )
        grouped: dict[str, list[TraceSpanResponse]] = {}
        for span in spans:
            grouped.setdefault(span.trace_id, []).append(TraceSpanResponse.model_validate(span))

        summaries: list[TraceSummaryResponse] = []
        for trace_id, trace_spans in grouped.items():
            root = next((s for s in trace_spans if s.parent_span_id is None), trace_spans[0])
            summaries.append(
                TraceSummaryResponse(
                    trace_id=trace_id,
                    root_service=root.service_name,
                    root_operation=root.operation_name,
                    span_count=len(trace_spans),
                    error_count=sum(1 for s in trace_spans if s.status_code == "ERROR"),
                    duration_ms=max(s.duration_ms for s in trace_spans),
                    start_time=min(s.start_time for s in trace_spans),
                )
            )
        return build_paginated_response(summaries, total=total, page=page, limit=limit)

    async def get_trace_spans(
        self,
        organization_id: UUID,
        trace_id: str,
    ) -> list[TraceSpanResponse]:
        spans = await self._repo.get_trace_spans(organization_id, trace_id)
        if not spans:
            raise NotFoundError(f"Trace '{trace_id}' not found")
        return [TraceSpanResponse.model_validate(span) for span in spans]
