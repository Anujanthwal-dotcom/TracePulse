"""Unit tests for OpenTelemetry OTLP/HTTP protobuf and JSON ingestion."""

import gzip
from datetime import UTC, datetime

import httpx
import pytest
from opentelemetry.proto.collector.logs.v1.logs_service_pb2 import (
    ExportLogsServiceRequest,
    ExportLogsServiceResponse,
)
from opentelemetry.proto.collector.metrics.v1.metrics_service_pb2 import (
    ExportMetricsServiceRequest,
    ExportMetricsServiceResponse,
)
from opentelemetry.proto.collector.trace.v1.trace_service_pb2 import (
    ExportTraceServiceRequest,
    ExportTraceServiceResponse,
)
from opentelemetry.proto.common.v1.common_pb2 import AnyValue, KeyValue
from opentelemetry.proto.logs.v1.logs_pb2 import LogRecord as OtlpLogRecord
from opentelemetry.proto.logs.v1.logs_pb2 import ResourceLogs, ScopeLogs
from opentelemetry.proto.metrics.v1.metrics_pb2 import (
    Gauge,
    Metric,
    NumberDataPoint,
    ResourceMetrics,
    ScopeMetrics,
)
from opentelemetry.proto.resource.v1.resource_pb2 import Resource
from opentelemetry.proto.trace.v1.trace_pb2 import ResourceSpans, ScopeSpans, Span, Status

from tracepulse.telemetry.ingestion.otlp import parse_otlp_payload


def _kv(key: str, value: str) -> KeyValue:
    return KeyValue(key=key, value=AnyValue(string_value=value))


def test_parse_otlp_protobuf_falls_back_to_registered_service() -> None:
    now_ns = int(datetime.now(tz=UTC).timestamp() * 1_000_000_000)
    trace_id = bytes.fromhex("4bf92f3577b34da6a3ce929d0e0e4736")
    span_id = bytes.fromhex("00f067aa0ba902b7")

    pb_req = ExportTraceServiceRequest(
        resource_spans=[
            ResourceSpans(
                resource=Resource(attributes=[_kv("service.name", "unknown_service:python")]),
                scope_spans=[
                    ScopeSpans(
                        spans=[
                            Span(
                                trace_id=trace_id,
                                span_id=span_id,
                                name="GET /orders",
                                kind=Span.SpanKind.SPAN_KIND_SERVER,
                                start_time_unix_nano=now_ns,
                                end_time_unix_nano=now_ns + 42_000_000,
                                status=Status(code=Status.StatusCode.STATUS_CODE_ERROR),
                            )
                        ]
                    )
                ],
            )
        ]
    )

    compressed = gzip.compress(pb_req.SerializeToString())
    ingest_req, ack_bytes, ack_mime = parse_otlp_payload(
        "traces",
        compressed,
        content_type="application/x-protobuf",
        content_encoding="gzip",
        default_service_name="orders-api",
        default_environment="staging",
    )

    assert ack_mime == "application/x-protobuf"
    ExportTraceServiceResponse.FromString(ack_bytes)
    assert ingest_req.service_name == "orders-api"
    assert ingest_req.environment == "staging"
    assert len(ingest_req.spans) == 1
    assert ingest_req.spans[0].service_name == "orders-api"
    assert ingest_req.spans[0].trace_id == trace_id.hex()
    assert ingest_req.spans[0].status_code == "ERROR"
    assert ingest_req.spans[0].duration_ms == pytest.approx(42.0)


@pytest.mark.asyncio
async def test_otlp_routes_accept_protobuf_and_json_with_api_key(
    api_client: httpx.AsyncClient,
) -> None:
    reg = await api_client.post(
        "/api/v1/auth/register",
        json={
            "email": "otel-owner@tracepulse.dev",
            "password": "StrongPassword123!",
            "name": "OTel Owner",
            "organizationName": "OTel Org",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["accessToken"]
    org_id = reg.json()["user"]["memberships"][0]["organizationId"]
    bearer_headers = {"Authorization": f"Bearer {token}", "X-Organization-Id": org_id}

    proj = await api_client.post(
        "/api/v1/projects",
        json={"name": "Core"},
        headers=bearer_headers,
    )
    assert proj.status_code == 201

    app_res = await api_client.post(
        "/api/v1/applications",
        json={
            "projectId": proj.json()["id"],
            "name": "Billing API",
            "serviceName": "billing-api",
            "environment": "production",
            "language": "python",
        },
        headers=bearer_headers,
    )
    assert app_res.status_code == 201

    key_res = await api_client.post(
        "/api/v1/api-keys",
        json={"applicationId": app_res.json()["id"], "name": "otel-sdk"},
        headers=bearer_headers,
    )
    assert key_res.status_code == 201
    api_key = key_res.json()["rawKey"]
    otel_headers = {"X-Api-Key": api_key, "Content-Type": "application/x-protobuf"}

    now_ns = int(datetime.now(tz=UTC).timestamp() * 1_000_000_000)

    # 1. Standard root /v1/traces (OTLP protobuf)
    traces_pb = ExportTraceServiceRequest(
        resource_spans=[
            ResourceSpans(
                resource=Resource(attributes=[_kv("service.name", "billing-api")]),
                scope_spans=[
                    ScopeSpans(
                        spans=[
                            Span(
                                trace_id=bytes.fromhex("4bf92f3577b34da6a3ce929d0e0e4736"),
                                span_id=bytes.fromhex("00f067aa0ba902b7"),
                                name="POST /charge",
                                kind=Span.SpanKind.SPAN_KIND_SERVER,
                                start_time_unix_nano=now_ns,
                                end_time_unix_nano=now_ns + 25_000_000,
                                status=Status(code=Status.StatusCode.STATUS_CODE_OK),
                            )
                        ]
                    )
                ],
            )
        ]
    )
    tr_res = await api_client.post(
        "/v1/traces",
        content=traces_pb.SerializeToString(),
        headers=otel_headers,
    )
    assert tr_res.status_code == 200
    assert tr_res.headers["content-type"].startswith("application/x-protobuf")
    ExportTraceServiceResponse.FromString(tr_res.content)

    # 2. Versioned /api/v1/telemetry/v1/metrics (OTLP protobuf)
    metrics_pb = ExportMetricsServiceRequest(
        resource_metrics=[
            ResourceMetrics(
                resource=Resource(attributes=[_kv("service.name", "billing-api")]),
                scope_metrics=[
                    ScopeMetrics(
                        metrics=[
                            Metric(
                                name="http.server.duration",
                                unit="ms",
                                gauge=Gauge(
                                    data_points=[
                                        NumberDataPoint(
                                            time_unix_nano=now_ns,
                                            as_double=25.0,
                                        )
                                    ]
                                ),
                            )
                        ]
                    )
                ],
            )
        ]
    )
    mt_res = await api_client.post(
        "/api/v1/telemetry/v1/metrics",
        content=metrics_pb.SerializeToString(),
        headers=otel_headers,
    )
    assert mt_res.status_code == 200
    ExportMetricsServiceResponse.FromString(mt_res.content)

    # 3. Root /v1/logs (OTLP protobuf)
    logs_pb = ExportLogsServiceRequest(
        resource_logs=[
            ResourceLogs(
                resource=Resource(attributes=[_kv("service.name", "billing-api")]),
                scope_logs=[
                    ScopeLogs(
                        log_records=[
                            OtlpLogRecord(
                                time_unix_nano=now_ns,
                                severity_number=17,
                                severity_text="ERROR",
                                body=AnyValue(string_value="Upstream card decline"),
                            )
                        ]
                    )
                ],
            )
        ]
    )
    lg_res = await api_client.post(
        "/v1/logs",
        content=logs_pb.SerializeToString(),
        headers=otel_headers,
    )
    assert lg_res.status_code == 200
    ExportLogsServiceResponse.FromString(lg_res.content)

    # 4. OTLP JSON endpoint acceptance
    json_res = await api_client.post(
        "/v1/traces",
        json={
            "resourceSpans": [
                {
                    "resource": {
                        "attributes": [
                            {"key": "service.name", "value": {"stringValue": "billing-api"}}
                        ]
                    },
                    "scopeSpans": [
                        {
                            "spans": [
                                {
                                    "traceId": "S_kvNXezTaajzpKdDg5HNg==",
                                    "spanId": "APBnqgupArc=",
                                    "name": "GET /health",
                                    "kind": 2,
                                    "startTimeUnixNano": str(now_ns),
                                    "endTimeUnixNano": str(now_ns + 5_000_000),
                                }
                            ]
                        }
                    ],
                }
            ]
        },
        headers={"X-Api-Key": api_key},
    )
    assert json_res.status_code == 200
    assert json_res.json() == {}
