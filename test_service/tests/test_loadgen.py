"""Unit tests verifying OpenTelemetry signal generation in test_service."""

from pathlib import Path

import pytest
from opentelemetry.sdk._logs.export import InMemoryLogRecordExporter
from opentelemetry.sdk.metrics.export import InMemoryMetricReader
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter

from test_service.cli import build_parser, load_env_file
from test_service.loadgen import LoadTestConfig, run_load_test
from test_service.telemetry import build_telemetry_providers


def test_load_generator_emits_correlated_otel_spans_metrics_and_logs() -> None:
    span_exporter = InMemorySpanExporter()
    metric_reader = InMemoryMetricReader()
    log_exporter = InMemoryLogRecordExporter()

    providers = build_telemetry_providers(
        endpoint="http://localhost:8000",
        api_key="tp_live_test_key",
        service_name="checkout-api",
        environment="staging",
        span_exporter=span_exporter,
        metric_reader=metric_reader,
        log_exporter=log_exporter,
    )

    try:
        summary = run_load_test(
            LoadTestConfig(
                endpoint="http://localhost:8000",
                api_key="tp_live_test_key",
                service_name="checkout-api",
                environment="staging",
                requests=6,
                concurrency=2,
                error_rate=0.5,
                min_latency_ms=1.0,
                max_latency_ms=2.0,
                delay_ms=0.0,
            ),
            providers=providers,
        )
    finally:
        providers.shutdown()

    assert summary.total_requests == 6
    spans = span_exporter.get_finished_spans()
    assert len(spans) == 12  # 6 parent SERVER spans + 6 child CLIENT spans
    assert all(span.resource.attributes["service.name"] == "checkout-api" for span in spans)

    metrics_data = metric_reader.get_metrics_data()
    assert metrics_data is not None
    metric_names = {
        metric.name
        for rm in metrics_data.resource_metrics
        for sm in rm.scope_metrics
        for metric in sm.metrics
    }
    assert "http.server.requests" in metric_names
    assert "http.server.request.duration" in metric_names

    logs = log_exporter.get_finished_logs()
    assert len(logs) == 6
    assert all(entry.log_record.trace_id != 0 for entry in logs)


def test_load_env_file_populates_cli_defaults(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    env_file = tmp_path / ".env"
    env_file.write_text(
        "\n".join(
            [
                "# comment",
                "TRACEPULSE_OTLP_ENDPOINT=http://127.0.0.1:9999",
                "TRACEPULSE_API_KEY=tp_live_env_test",
                "OTEL_SERVICE_NAME=orders-api",
                "TRACEPULSE_ENVIRONMENT=staging",
                "TRACEPULSE_REQUESTS=25",
                "TRACEPULSE_CONCURRENCY=2",
                "TRACEPULSE_ERROR_RATE=0.25",
                "TRACEPULSE_DELAY_MS=5.0",
            ]
        ),
        encoding="utf-8",
    )

    for key in (
        "TRACEPULSE_OTLP_ENDPOINT",
        "TRACEPULSE_API_KEY",
        "OTEL_SERVICE_NAME",
        "TRACEPULSE_ENVIRONMENT",
        "TRACEPULSE_REQUESTS",
        "TRACEPULSE_CONCURRENCY",
        "TRACEPULSE_ERROR_RATE",
        "TRACEPULSE_DELAY_MS",
    ):
        monkeypatch.delenv(key, raising=False)

    load_env_file(env_file)
    args = build_parser().parse_args([])
    assert args.endpoint == "http://127.0.0.1:9999"
    assert args.api_key == "tp_live_env_test"
    assert args.service_name == "orders-api"
    assert args.environment == "staging"
    assert args.requests == 25
    assert args.concurrency == 2
    assert args.error_rate == 0.25
    assert args.delay_ms == 5.0
