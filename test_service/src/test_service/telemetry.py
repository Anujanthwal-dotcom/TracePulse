"""OpenTelemetry TracerProvider, MeterProvider, and LoggerProvider setup."""

import logging
from dataclasses import dataclass

from opentelemetry.exporter.otlp.proto.http._log_exporter import OTLPLogExporter
from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.metrics import Meter
from opentelemetry.sdk._logs import LoggerProvider, LoggingHandler
from opentelemetry.sdk._logs.export import BatchLogRecordProcessor, LogRecordExporter
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import MetricReader, PeriodicExportingMetricReader
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor, SpanExporter
from opentelemetry.trace import Tracer


@dataclass
class TelemetryProviders:
    """Holds configured OpenTelemetry providers and flush/shutdown lifecycle helpers."""

    tracer_provider: TracerProvider
    meter_provider: MeterProvider
    logger_provider: LoggerProvider
    tracer: Tracer
    meter: Meter
    logger: logging.Logger
    _log_handler: LoggingHandler

    def flush(self, timeout_millis: int = 10_000) -> None:
        self.tracer_provider.force_flush(timeout_millis=timeout_millis)
        self.meter_provider.force_flush(timeout_millis=timeout_millis)
        self.logger_provider.force_flush(timeout_millis=timeout_millis)

    def shutdown(self) -> None:
        self.logger.removeHandler(self._log_handler)
        self.tracer_provider.shutdown()
        self.meter_provider.shutdown()
        self.logger_provider.shutdown()


def build_telemetry_providers(
    *,
    endpoint: str,
    api_key: str,
    service_name: str,
    environment: str = "production",
    span_exporter: SpanExporter | None = None,
    metric_reader: MetricReader | None = None,
    log_exporter: LogRecordExporter | None = None,
) -> TelemetryProviders:
    """Create OpenTelemetry Tracer, Meter, and Logger providers targeting TracePulse."""
    base_url = endpoint.rstrip("/")
    headers = {"x-api-key": api_key.strip()}
    resource = Resource.create(
        {
            "service.name": service_name.strip(),
            "deployment.environment": environment.strip().lower(),
            "service.version": "0.1.0",
        }
    )

    resolved_span_exporter = span_exporter or OTLPSpanExporter(
        endpoint=f"{base_url}/v1/traces",
        headers=headers,
    )
    tracer_provider = TracerProvider(resource=resource)
    tracer_provider.add_span_processor(BatchSpanProcessor(resolved_span_exporter))

    resolved_metric_reader = metric_reader or PeriodicExportingMetricReader(
        OTLPMetricExporter(
            endpoint=f"{base_url}/v1/metrics",
            headers=headers,
        ),
        export_interval_millis=2_000,
    )
    meter_provider = MeterProvider(
        resource=resource,
        metric_readers=[resolved_metric_reader],
    )

    resolved_log_exporter = log_exporter or OTLPLogExporter(
        endpoint=f"{base_url}/v1/logs",
        headers=headers,
    )
    logger_provider = LoggerProvider(resource=resource)
    logger_provider.add_log_record_processor(BatchLogRecordProcessor(resolved_log_exporter))

    log_handler = LoggingHandler(level=logging.INFO, logger_provider=logger_provider)
    otel_logger = logging.getLogger(f"test_service.{service_name}.{id(logger_provider)}")
    otel_logger.setLevel(logging.INFO)
    otel_logger.propagate = False
    otel_logger.addHandler(log_handler)

    return TelemetryProviders(
        tracer_provider=tracer_provider,
        meter_provider=meter_provider,
        logger_provider=logger_provider,
        tracer=tracer_provider.get_tracer("tracepulse.test_service", "0.1.0"),
        meter=meter_provider.get_meter("tracepulse.test_service", "0.1.0"),
        logger=otel_logger,
        _log_handler=log_handler,
    )
