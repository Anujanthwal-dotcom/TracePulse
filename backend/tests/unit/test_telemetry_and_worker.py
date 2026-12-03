"""Unit tests for telemetry processing, anomaly detection, AI engine, and ARQ tasks."""

from uuid import UUID

from tracepulse.ai.investigation.engine import IncidentInvestigationEngine
from tracepulse.ai.providers.factory import DeterministicNoopLLMProvider
from tracepulse.anomaly_detection.detector import StatisticalAnomalyDetector
from tracepulse.common.storage import ObjectStorageProtocol
from tracepulse.config.settings import Settings
from tracepulse.database.session import PostgresClient
from tracepulse.models.auth import Organization
from tracepulse.repositories.ai_repo import AiInvestigationRepository
from tracepulse.repositories.telemetry_repo import TelemetryRepository
from tracepulse.schemas.telemetry import TelemetryIngestRequest
from tracepulse.telemetry.processing.processor import TelemetryBatchProcessor
from tracepulse.workers.tasks import process_telemetry_batch, run_ai_investigation
from tracepulse.workers.worker import WorkerSettings


class FakeStorage:
    raw_bucket = "tracepulse-raw"
    processed_bucket = "tracepulse-processed"

    def ensure_bucket(self, bucket: str) -> None:
        return None

    def upload_bytes(self, key: str, data: bytes, *, bucket=None, content_type="") -> str:
        return key

    def download_bytes(self, key: str, *, bucket=None) -> bytes:
        return b"{}"

    def upload_json(self, key: str, payload: object, *, bucket=None) -> str:
        return key

    def download_json(self, key: str, *, bucket=None) -> object:
        return {}

    def upload_parquet(self, key: str, df, *, bucket=None) -> str:
        return key

    def download_parquet(self, key: str, *, bucket=None):
        raise NotImplementedError


def test_telemetry_processor_and_anomaly_detector() -> None:
    processor = TelemetryBatchProcessor()
    req = TelemetryIngestRequest.model_validate(
        {
            "serviceName": "orders-svc",
            "environment": "Production",
            "logs": [{"severity": "ERROR", "body": "DB pool exhausted", "traceId": "trace-001"}],
            "metrics": [{"name": "db.pool.wait_ms", "value": 240.0}],
            "spans": [
                {
                    "traceId": "trace-001",
                    "spanId": "span-01",
                    "operationName": "SELECT orders",
                    "statusCode": "ERROR",
                    "durationMs": 1200.0,
                }
            ],
        }
    )
    batch = processor.process(
        req,
        organization_id=UUID("00000000-0000-0000-0000-000000000001"),
    )
    assert len(batch.logs) == 1
    assert batch.logs[0].attributes is not None
    assert batch.logs[0].attributes["is_error"] is True
    assert batch.spans[0].attributes is not None
    assert batch.spans[0].attributes["latency_tier"] == "slow"
    assert len(batch.service_rollups) == 1
    assert batch.service_rollups[0]["error_rate"] == 100.0

    detector = StatisticalAnomalyDetector(z_threshold=2.5, min_samples=5)
    normal = detector.evaluate([10.0, 11.0, 9.5, 10.2, 10.5])
    assert normal.is_anomaly is False
    spike = detector.evaluate([10.0, 11.0, 9.5, 10.2, 50.0])
    assert spike.is_anomaly is True
    assert spike.z_score > 2.5


async def test_worker_tasks_process_batch_and_investigation(
    test_settings: Settings,
    postgres_client: PostgresClient,
) -> None:
    async with postgres_client.async_session_scope() as session:
        org = Organization(name="Worker Test Org", slug="worker-test-org")
        session.add(org)
        await session.flush()
        org_id = org.id

        batch = await TelemetryRepository(session).create_batch(
            organization_id=org_id,
            application_id=None,
            telemetry_type="logs",
            record_count=2,
        )
        batch_id = batch.id

    storage: ObjectStorageProtocol = FakeStorage()  # type: ignore[assignment]
    ctx = {
        "settings": test_settings,
        "postgres": postgres_client,
        "storage": storage,
        "llm_provider": DeterministicNoopLLMProvider(),
        "telemetry_processor": TelemetryBatchProcessor(),
    }

    result = await process_telemetry_batch(
        ctx,
        batch_id=str(batch_id),
        organization_id=str(org_id),
        payload={
            "serviceName": "auth-svc",
            "environment": "production",
            "logs": [{"severity": "ERROR", "body": "Token verification failed"}],
            "spans": [
                {
                    "traceId": "tr-12345678",
                    "spanId": "sp-1",
                    "operationName": "POST /auth/login",
                    "statusCode": "ERROR",
                    "durationMs": 310.0,
                }
            ],
        },
    )
    assert result["logs"] == 1
    assert result["spans"] == 1

    async with postgres_client.async_session_scope() as session:
        from uuid import uuid4

        from tracepulse.core.security import hash_password
        from tracepulse.models.auth import User

        user = User(
            email="worker-sre@tracepulse.dev",
            password_hash=hash_password("StrongPassword123!"),
            name="Worker SRE",
        )
        session.add(user)
        await session.flush()
        inv_req = await AiInvestigationRepository(session).create_request(
            organization_id=org_id,
            user_id=user.id,
            incident_id=None,
            question="Which service is producing the most errors?",
            correlation_id=str(uuid4()),
        )
        inv_id = inv_req.id

    inv_res = await run_ai_investigation(
        ctx,
        request_id=str(inv_id),
        organization_id=str(org_id),
        question="Which service is producing the most errors?",
    )
    assert inv_res["status"] == "SUCCEEDED"

    async with postgres_client.async_session_scope() as session:
        loaded = await AiInvestigationRepository(session).get_by_id(inv_id)
        assert loaded is not None
        assert loaded.status == "SUCCEEDED"
        assert "auth-svc" in (loaded.answer_summary or "")

    assert len(WorkerSettings.functions) == 2
    engine = IncidentInvestigationEngine(DeterministicNoopLLMProvider())
    assert isinstance(engine, IncidentInvestigationEngine)
