"""Repository for telemetry batches, logs, metrics, trace spans, and service health."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.models.telemetry import (
    LogRecord,
    MetricSample,
    ServiceHealthSnapshot,
    TelemetryBatch,
    TraceSpan,
)


class TelemetryRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create_batch(
        self,
        *,
        organization_id: UUID,
        application_id: UUID | None,
        telemetry_type: str,
        record_count: int,
        raw_object_key: str | None = None,
    ) -> TelemetryBatch:
        batch = TelemetryBatch(
            organization_id=organization_id,
            application_id=application_id,
            telemetry_type=telemetry_type,
            record_count=record_count,
            raw_object_key=raw_object_key,
        )
        self._session.add(batch)
        await self._session.flush()
        return batch

    async def add_logs(self, records: list[LogRecord]) -> None:
        self._session.add_all(records)
        await self._session.flush()

    async def add_metrics(self, samples: list[MetricSample]) -> None:
        self._session.add_all(samples)
        await self._session.flush()

    async def add_spans(self, spans: list[TraceSpan]) -> None:
        self._session.add_all(spans)
        await self._session.flush()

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
        skip: int = 0,
        limit: int = 50,
    ) -> tuple[list[LogRecord], int]:
        filters = [LogRecord.organization_id == organization_id]
        if service_name:
            filters.append(LogRecord.service_name == service_name)
        if severity:
            filters.append(LogRecord.severity == severity.upper())
        if trace_id:
            filters.append(LogRecord.trace_id == trace_id)
        if start_time:
            filters.append(LogRecord.timestamp >= start_time)
        if end_time:
            filters.append(LogRecord.timestamp <= end_time)
        if search:
            filters.append(LogRecord.body.ilike(f"%{search}%"))

        total_stmt = select(func.count(LogRecord.id)).where(*filters)
        total = int((await self._session.execute(total_stmt)).scalar_one())

        rows_stmt = (
            select(LogRecord)
            .where(*filters)
            .order_by(LogRecord.timestamp.desc())
            .offset(skip)
            .limit(limit)
        )
        rows = list((await self._session.execute(rows_stmt)).scalars().all())
        return rows, total

    async def query_metrics(
        self,
        organization_id: UUID,
        *,
        service_name: str | None = None,
        name: str | None = None,
        start_time: datetime | None = None,
        end_time: datetime | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list[MetricSample], int]:
        filters = [MetricSample.organization_id == organization_id]
        if service_name:
            filters.append(MetricSample.service_name == service_name)
        if name:
            filters.append(MetricSample.name == name)
        if start_time:
            filters.append(MetricSample.timestamp >= start_time)
        if end_time:
            filters.append(MetricSample.timestamp <= end_time)

        total_stmt = select(func.count(MetricSample.id)).where(*filters)
        total = int((await self._session.execute(total_stmt)).scalar_one())

        rows_stmt = (
            select(MetricSample)
            .where(*filters)
            .order_by(MetricSample.timestamp.desc())
            .offset(skip)
            .limit(limit)
        )
        rows = list((await self._session.execute(rows_stmt)).scalars().all())
        return rows, total

    async def query_spans(
        self,
        organization_id: UUID,
        *,
        service_name: str | None = None,
        trace_id: str | None = None,
        status_code: str | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> tuple[list[TraceSpan], int]:
        filters = [TraceSpan.organization_id == organization_id]
        if service_name:
            filters.append(TraceSpan.service_name == service_name)
        if trace_id:
            filters.append(TraceSpan.trace_id == trace_id)
        if status_code:
            filters.append(TraceSpan.status_code == status_code)

        total_stmt = select(func.count(TraceSpan.id)).where(*filters)
        total = int((await self._session.execute(total_stmt)).scalar_one())

        rows_stmt = (
            select(TraceSpan)
            .where(*filters)
            .order_by(TraceSpan.start_time.desc())
            .offset(skip)
            .limit(limit)
        )
        rows = list((await self._session.execute(rows_stmt)).scalars().all())
        return rows, total

    async def get_trace_spans(self, organization_id: UUID, trace_id: str) -> list[TraceSpan]:
        stmt = (
            select(TraceSpan)
            .where(
                TraceSpan.organization_id == organization_id,
                TraceSpan.trace_id == trace_id,
            )
            .order_by(TraceSpan.start_time.asc())
        )
        return list((await self._session.execute(stmt)).scalars().all())

    async def list_service_health(self, organization_id: UUID) -> list[ServiceHealthSnapshot]:
        stmt = (
            select(ServiceHealthSnapshot)
            .where(ServiceHealthSnapshot.organization_id == organization_id)
            .order_by(ServiceHealthSnapshot.service_name.asc())
        )
        return list((await self._session.execute(stmt)).scalars().all())

    async def count_logs_since(self, organization_id: UUID, since: datetime) -> int:
        stmt = select(func.count(LogRecord.id)).where(
            LogRecord.organization_id == organization_id,
            LogRecord.timestamp >= since,
        )
        return int((await self._session.execute(stmt)).scalar_one())

    async def count_traces_since(self, organization_id: UUID, since: datetime) -> int:
        stmt = select(func.count(func.distinct(TraceSpan.trace_id))).where(
            TraceSpan.organization_id == organization_id,
            TraceSpan.start_time >= since,
        )
        return int((await self._session.execute(stmt)).scalar_one())

    async def query_spans_since(
        self,
        organization_id: UUID,
        *,
        service_names: list[str],
        since: datetime,
    ) -> list[TraceSpan]:
        if not service_names:
            return []
        stmt = select(TraceSpan).where(
            TraceSpan.organization_id == organization_id,
            TraceSpan.service_name.in_(service_names),
            TraceSpan.start_time >= since,
        )
        return list((await self._session.execute(stmt)).scalars().all())

    async def query_metrics_since(
        self,
        organization_id: UUID,
        *,
        metric_name: str,
        since: datetime,
        application_id: UUID | None = None,
    ) -> list[MetricSample]:
        filters = [
            MetricSample.organization_id == organization_id,
            MetricSample.name == metric_name,
            MetricSample.timestamp >= since,
        ]
        if application_id is not None:
            filters.append(MetricSample.application_id == application_id)
        stmt = select(MetricSample).where(*filters).order_by(MetricSample.timestamp.desc())
        return list((await self._session.execute(stmt)).scalars().all())
