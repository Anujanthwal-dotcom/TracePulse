"""Unit tests for worker sliding-window rollups, Parquet export, alerts, and embeddings."""

from datetime import UTC, datetime
from typing import Any
from uuid import UUID

import polars as pl
import pytest
from sqlalchemy import select

from tracepulse.ai.embeddings.service import LocalHashingEmbeddingService, build_embedding_service
from tracepulse.common.storage import ObjectStorageProtocol
from tracepulse.core.constants import AlertSeverity, ProcessingStatus
from tracepulse.database.session import PostgresClient
from tracepulse.models.auth import Organization
from tracepulse.models.incident import AlertRule, Incident
from tracepulse.models.telemetry import ServiceHealthSnapshot, TelemetryBatch
from tracepulse.telemetry.processing.processor import TelemetryBatchProcessor
from tracepulse.workers.tasks import process_telemetry_batch


class _FakeStorage(ObjectStorageProtocol):
    def __init__(self) -> None:
        self.ensured_buckets: list[str] = []
        self.parquet_uploads: dict[str, pl.DataFrame] = {}

    @property
    def raw_bucket(self) -> str:
        return "tracepulse-raw"

    @property
    def processed_bucket(self) -> str:
        return "tracepulse-processed"

    def ensure_bucket(self, bucket_name: str | None = None) -> None:
        if bucket_name:
            self.ensured_buckets.append(bucket_name)

    def upload_bytes(
        self,
        key: str,
        data: bytes,
        *,
        bucket: str | None = None,
        content_type: str = "application/octet-stream",
    ) -> str:
        return key

    def download_bytes(self, key: str, *, bucket: str | None = None) -> bytes:
        return b""

    def upload_json(self, key: str, payload: Any, *, bucket: str | None = None) -> str:
        return key

    def download_json(self, key: str, *, bucket: str | None = None) -> Any:
        return {}

    def upload_parquet(self, key: str, df: pl.DataFrame, *, bucket: str | None = None) -> str:
        self.parquet_uploads[key] = df
        return key

    def download_parquet(self, key: str, *, bucket: str | None = None) -> pl.DataFrame:
        return self.parquet_uploads[key]


@pytest.mark.asyncio
async def test_worker_computes_sliding_window_rollups_exports_parquet_and_triggers_alert(
    postgres_client: PostgresClient,
) -> None:
    storage = _FakeStorage()
    processor = TelemetryBatchProcessor()

    async with postgres_client.async_session_scope() as session:
        org = Organization(name="Worker Org", slug="worker-org")
        session.add(org)
        await session.flush()

        rule = AlertRule(
            organization_id=org.id,
            name="High Checkout Error Rate",
            metric_name="error_rate",
            condition_operator="gte",
            threshold=25.0,
            window_minutes=60,
            severity=AlertSeverity.HIGH.value,
            is_enabled=True,
        )
        session.add(rule)
        await session.flush()

        batch_one = TelemetryBatch(
            organization_id=org.id,
            telemetry_type="traces",
            record_count=2,
            status=ProcessingStatus.PENDING.value,
        )
        batch_two = TelemetryBatch(
            organization_id=org.id,
            telemetry_type="traces",
            record_count=2,
            status=ProcessingStatus.PENDING.value,
        )
        session.add_all([batch_one, batch_two])
        await session.flush()
        org_id = org.id
        b1_id = str(batch_one.id)
        b2_id = str(batch_two.id)

    ctx: dict[str, Any] = {
        "postgres": postgres_client,
        "storage": storage,
        "telemetry_processor": processor,
    }
    now_iso = datetime.now(tz=UTC).isoformat()

    await process_telemetry_batch(
        ctx,
        batch_id=b1_id,
        organization_id=str(org_id),
        payload={
            "serviceName": "checkout-api",
            "environment": "production",
            "spans": [
                {
                    "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
                    "spanId": "00f067aa0ba902b1",
                    "operationName": "GET /orders",
                    "statusCode": "OK",
                    "durationMs": 20.0,
                    "startTime": now_iso,
                },
                {
                    "traceId": "4bf92f3577b34da6a3ce929d0e0e4737",
                    "spanId": "00f067aa0ba902b2",
                    "operationName": "GET /orders",
                    "statusCode": "OK",
                    "durationMs": 40.0,
                    "startTime": now_iso,
                },
            ],
        },
    )

    # Batch 2 has 2 ERROR spans; sliding window over all 4 spans should yield 50% error rate
    # and request_rate=4.0, triggering the >=25% alert rule once.
    await process_telemetry_batch(
        ctx,
        batch_id=b2_id,
        organization_id=str(org_id),
        payload={
            "serviceName": "checkout-api",
            "environment": "production",
            "spans": [
                {
                    "traceId": "4bf92f3577b34da6a3ce929d0e0e4738",
                    "spanId": "00f067aa0ba902b3",
                    "operationName": "POST /checkout",
                    "statusCode": "ERROR",
                    "durationMs": 200.0,
                    "startTime": now_iso,
                },
                {
                    "traceId": "4bf92f3577b34da6a3ce929d0e0e4739",
                    "spanId": "00f067aa0ba902b4",
                    "operationName": "POST /checkout",
                    "statusCode": "ERROR",
                    "durationMs": 300.0,
                    "startTime": now_iso,
                },
            ],
        },
    )

    assert len(storage.parquet_uploads) == 2

    async with postgres_client.async_session_scope() as session:
        snaps = list(
            (
                await session.execute(
                    select(ServiceHealthSnapshot).where(
                        ServiceHealthSnapshot.organization_id == org_id
                    )
                )
            )
            .scalars()
            .all()
        )
        assert len(snaps) == 1
        assert snaps[0].request_rate == 4.0
        assert snaps[0].error_rate == 50.0
        assert snaps[0].status == "degraded"

        batch2 = await session.get(TelemetryBatch, UUID(b2_id))
        assert batch2 is not None
        assert batch2.status == ProcessingStatus.SUCCEEDED.value
        assert batch2.processed_object_key == f"processed/{org_id}/{b2_id}.parquet"

        incidents = list(
            (
                await session.execute(
                    select(Incident).where(Incident.organization_id == org_id)
                )
            )
            .scalars()
            .all()
        )
        assert len(incidents) == 1
        assert incidents[0].service_name == "checkout-api"
        assert "High Checkout Error Rate" in incidents[0].title


@pytest.mark.asyncio
async def test_local_embedding_service_produces_normalized_vectors(
    test_settings: Any,
) -> None:
    embedder = build_embedding_service(test_settings)
    assert isinstance(embedder, LocalHashingEmbeddingService)
    vectors = await embedder.embed_texts(["checkout database timeout", ""])
    assert len(vectors) == 2
    assert len(vectors[0]) == 64
    assert sum(v * v for v in vectors[0]) == pytest.approx(1.0, abs=1e-4)
    assert all(v == 0.0 for v in vectors[1])
