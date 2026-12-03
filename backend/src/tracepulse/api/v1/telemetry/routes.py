"""Telemetry ingestion routes (custom JSON & standard OpenTelemetry OTLP/HTTP)."""

from arq.connections import ArqRedis
from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.api.dependencies.auth import TelemetryAuthContext, get_telemetry_auth_context
from tracepulse.api.dependencies.db import get_arq_pool, get_db_session, get_object_storage
from tracepulse.common.storage import ObjectStorageProtocol
from tracepulse.schemas.telemetry import TelemetryIngestRequest, TelemetryIngestResponse
from tracepulse.services.telemetry_service import TelemetryService
from tracepulse.telemetry.ingestion.otlp import OtlpSignal, parse_otlp_payload

router = APIRouter(prefix="/telemetry", tags=["Telemetry"])
otlp_router = APIRouter(prefix="/v1", tags=["OpenTelemetry OTLP"])


@router.post(
    "/ingest",
    response_model=TelemetryIngestResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
async def ingest_telemetry(
    dto: TelemetryIngestRequest,
    request: Request,
    auth: TelemetryAuthContext = Depends(get_telemetry_auth_context),
    session: AsyncSession = Depends(get_db_session),
    storage: ObjectStorageProtocol | None = Depends(get_object_storage),
    arq_pool: ArqRedis | None = Depends(get_arq_pool),
) -> TelemetryIngestResponse:
    correlation_id = getattr(request.state, "correlation_id", None)
    return await TelemetryService(session, storage=storage, arq_pool=arq_pool).ingest(
        auth.organization_id,
        dto,
        application_id=auth.application_id,
        correlation_id=correlation_id,
    )


async def _handle_otlp_export(
    signal: OtlpSignal,
    *,
    request: Request,
    auth: TelemetryAuthContext,
    session: AsyncSession,
    storage: ObjectStorageProtocol | None,
    arq_pool: ArqRedis | None,
) -> Response:
    raw_body = await request.body()
    ingest_req, ack_bytes, ack_mime = parse_otlp_payload(
        signal,
        raw_body,
        content_type=request.headers.get("content-type"),
        content_encoding=request.headers.get("content-encoding"),
        default_service_name=auth.default_service_name,
        default_environment=auth.default_environment,
    )
    total_records = len(ingest_req.logs) + len(ingest_req.metrics) + len(ingest_req.spans)
    if total_records > 0:
        correlation_id = getattr(request.state, "correlation_id", None)
        await TelemetryService(session, storage=storage, arq_pool=arq_pool).ingest(
            auth.organization_id,
            ingest_req,
            application_id=auth.application_id,
            correlation_id=correlation_id,
        )
    return Response(content=ack_bytes, media_type=ack_mime, status_code=status.HTTP_200_OK)


@otlp_router.post("/traces", status_code=status.HTTP_200_OK)
async def ingest_otlp_traces(
    request: Request,
    auth: TelemetryAuthContext = Depends(get_telemetry_auth_context),
    session: AsyncSession = Depends(get_db_session),
    storage: ObjectStorageProtocol | None = Depends(get_object_storage),
    arq_pool: ArqRedis | None = Depends(get_arq_pool),
) -> Response:
    return await _handle_otlp_export(
        "traces",
        request=request,
        auth=auth,
        session=session,
        storage=storage,
        arq_pool=arq_pool,
    )


@otlp_router.post("/metrics", status_code=status.HTTP_200_OK)
async def ingest_otlp_metrics(
    request: Request,
    auth: TelemetryAuthContext = Depends(get_telemetry_auth_context),
    session: AsyncSession = Depends(get_db_session),
    storage: ObjectStorageProtocol | None = Depends(get_object_storage),
    arq_pool: ArqRedis | None = Depends(get_arq_pool),
) -> Response:
    return await _handle_otlp_export(
        "metrics",
        request=request,
        auth=auth,
        session=session,
        storage=storage,
        arq_pool=arq_pool,
    )


@otlp_router.post("/logs", status_code=status.HTTP_200_OK)
async def ingest_otlp_logs(
    request: Request,
    auth: TelemetryAuthContext = Depends(get_telemetry_auth_context),
    session: AsyncSession = Depends(get_db_session),
    storage: ObjectStorageProtocol | None = Depends(get_object_storage),
    arq_pool: ArqRedis | None = Depends(get_arq_pool),
) -> Response:
    return await _handle_otlp_export(
        "logs",
        request=request,
        auth=auth,
        session=session,
        storage=storage,
        arq_pool=arq_pool,
    )


router.include_router(otlp_router)
