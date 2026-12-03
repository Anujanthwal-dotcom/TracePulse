"""OpenTelemetry OTLP/HTTP (protobuf and JSON) ingestion parser."""

import gzip
from datetime import UTC, datetime
from typing import Any, Literal

from google.protobuf.json_format import Parse as parse_pb_json
from google.protobuf.message import DecodeError, Message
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
from opentelemetry.proto.metrics.v1.metrics_pb2 import NumberDataPoint
from opentelemetry.proto.trace.v1.trace_pb2 import Span, Status

from tracepulse.core.constants import LogSeverity
from tracepulse.core.exceptions import TelemetryValidationError
from tracepulse.schemas.telemetry import (
    LogIngestItem,
    MetricIngestItem,
    SpanIngestItem,
    TelemetryIngestRequest,
)

OtlpSignal = Literal["traces", "metrics", "logs"]

_SPAN_KIND_MAP: dict[int, str] = {
    Span.SpanKind.SPAN_KIND_UNSPECIFIED: "INTERNAL",
    Span.SpanKind.SPAN_KIND_INTERNAL: "INTERNAL",
    Span.SpanKind.SPAN_KIND_SERVER: "SERVER",
    Span.SpanKind.SPAN_KIND_CLIENT: "CLIENT",
    Span.SpanKind.SPAN_KIND_PRODUCER: "PRODUCER",
    Span.SpanKind.SPAN_KIND_CONSUMER: "CONSUMER",
}

_REQUEST_TYPES: dict[OtlpSignal, type[Message]] = {
    "traces": ExportTraceServiceRequest,
    "metrics": ExportMetricsServiceRequest,
    "logs": ExportLogsServiceRequest,
}

_RESPONSE_TYPES: dict[OtlpSignal, type[Message]] = {
    "traces": ExportTraceServiceResponse,
    "metrics": ExportMetricsServiceResponse,
    "logs": ExportLogsServiceResponse,
}


def _any_value_to_python(value: AnyValue) -> Any:
    which = value.WhichOneof("value")
    if which == "string_value":
        return value.string_value
    if which == "bool_value":
        return value.bool_value
    if which == "int_value":
        return value.int_value
    if which == "double_value":
        return value.double_value
    if which == "array_value":
        return [_any_value_to_python(item) for item in value.array_value.values]
    if which == "kvlist_value":
        return _kv_list_to_dict(value.kvlist_value.values)
    if which == "bytes_value":
        return value.bytes_value.hex()
    return None


def _kv_list_to_dict(pairs: Any) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for kv in pairs:
        if isinstance(kv, KeyValue) and kv.key:
            result[kv.key] = _any_value_to_python(kv.value)
    return result


def _ns_to_datetime(ns: int) -> datetime | None:
    if ns <= 0:
        return None
    return datetime.fromtimestamp(ns / 1_000_000_000, tz=UTC)


def _extract_service_name(resource_attrs: dict[str, Any], fallback: str | None) -> str:
    raw = resource_attrs.get("service.name")
    if isinstance(raw, str):
        cleaned = raw.strip()
        if cleaned and not cleaned.startswith("unknown_service"):
            return cleaned
    if fallback and fallback.strip():
        return fallback.strip()
    if isinstance(raw, str) and raw.strip():
        return raw.strip()
    return "unknown-service"


def _extract_environment(resource_attrs: dict[str, Any], fallback: str | None) -> str:
    for key in ("deployment.environment.name", "deployment.environment", "environment"):
        val = resource_attrs.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip().lower()
    if fallback and fallback.strip():
        return fallback.strip().lower()
    return "production"


def _number_dp_value(dp: NumberDataPoint) -> float:
    which = dp.WhichOneof("value")
    if which == "as_double":
        return float(dp.as_double)
    if which == "as_int":
        return float(dp.as_int)
    return 0.0


def _map_log_severity(severity_number: int, severity_text: str) -> LogSeverity:
    text_upper = severity_text.strip().upper()
    if text_upper in {"TRACE", "DEBUG", "INFO", "WARN", "ERROR", "FATAL"}:
        return LogSeverity(text_upper)
    if text_upper == "WARNING":
        return LogSeverity.WARN
    if text_upper in {"CRITICAL", "EMERGENCY", "ALERT"}:
        return LogSeverity.FATAL
    if severity_number >= 21:
        return LogSeverity.FATAL
    if severity_number >= 17:
        return LogSeverity.ERROR
    if severity_number >= 13:
        return LogSeverity.WARN
    if severity_number >= 9:
        return LogSeverity.INFO
    if severity_number >= 5:
        return LogSeverity.DEBUG
    if severity_number >= 1:
        return LogSeverity.TRACE
    return LogSeverity.INFO


def _decode_request_message(
    signal: OtlpSignal,
    raw_body: bytes,
    *,
    content_type: str | None,
    content_encoding: str | None,
) -> tuple[Message, bool]:
    payload = raw_body
    if content_encoding and "gzip" in content_encoding.lower():
        try:
            payload = gzip.decompress(raw_body)
        except OSError as exc:
            raise TelemetryValidationError(
                "Invalid gzip-compressed OTLP payload",
                cause=exc,
            ) from exc

    req_cls = _REQUEST_TYPES[signal]
    msg = req_cls()
    is_json = bool(content_type and "application/json" in content_type.lower())
    if is_json:
        try:
            parse_pb_json(payload.decode("utf-8"), msg, ignore_unknown_fields=True)
        except Exception as exc:
            raise TelemetryValidationError(
                f"Invalid OTLP JSON payload for {signal}: {exc}",
                cause=exc,
            ) from exc
    else:
        try:
            msg.ParseFromString(payload)
        except DecodeError as exc:
            raise TelemetryValidationError(
                f"Invalid OTLP protobuf payload for {signal}: {exc}",
                cause=exc,
            ) from exc
    return msg, is_json


def _convert_traces(
    msg: ExportTraceServiceRequest,
    *,
    default_service: str | None,
    default_env: str | None,
) -> TelemetryIngestRequest:
    spans: list[SpanIngestItem] = []
    resolved_default_service = default_service
    resolved_default_env = default_env or "production"

    for rs in msg.resource_spans:
        res_attrs = _kv_list_to_dict(rs.resource.attributes)
        svc = _extract_service_name(res_attrs, default_service)
        env = _extract_environment(res_attrs, default_env)
        if resolved_default_service is None:
            resolved_default_service = svc
            resolved_default_env = env

        for ss in rs.scope_spans:
            scope_name = ss.scope.name.strip() if ss.scope.name else None
            for span in ss.spans:
                if not span.trace_id or not span.span_id:
                    continue
                attrs = _kv_list_to_dict(span.attributes)
                if scope_name:
                    attrs.setdefault("otel.scope.name", scope_name)
                if env:
                    attrs.setdefault("deployment.environment", env)
                if span.status.message:
                    attrs.setdefault("otel.status_message", span.status.message)

                start_dt = _ns_to_datetime(span.start_time_unix_nano)
                end_dt = _ns_to_datetime(span.end_time_unix_nano)
                duration_ms = max(
                    0.0,
                    (span.end_time_unix_nano - span.start_time_unix_nano) / 1_000_000.0,
                )
                status_code = (
                    "ERROR"
                    if span.status.code == Status.StatusCode.STATUS_CODE_ERROR
                    else "OK"
                )
                spans.append(
                    SpanIngestItem(
                        trace_id=span.trace_id.hex(),
                        span_id=span.span_id.hex(),
                        parent_span_id=span.parent_span_id.hex() if span.parent_span_id else None,
                        service_name=svc,
                        operation_name=span.name or "unnamed-span",
                        kind=_SPAN_KIND_MAP.get(span.kind, "INTERNAL"),
                        status_code=status_code,
                        duration_ms=round(duration_ms, 4),
                        start_time=start_dt,
                        end_time=end_dt,
                        attributes=attrs,
                    )
                )

    return TelemetryIngestRequest(
        service_name=resolved_default_service,
        environment=resolved_default_env,
        spans=spans,
    )


def _convert_metrics(
    msg: ExportMetricsServiceRequest,
    *,
    default_service: str | None,
    default_env: str | None,
) -> TelemetryIngestRequest:
    metrics: list[MetricIngestItem] = []
    resolved_default_service = default_service
    resolved_default_env = default_env or "production"

    for rm in msg.resource_metrics:
        res_attrs = _kv_list_to_dict(rm.resource.attributes)
        svc = _extract_service_name(res_attrs, default_service)
        env = _extract_environment(res_attrs, default_env)
        if resolved_default_service is None:
            resolved_default_service = svc
            resolved_default_env = env

        for sm in rm.scope_metrics:
            for metric in sm.metrics:
                data_kind = metric.WhichOneof("data")
                unit = metric.unit or None
                if data_kind == "gauge":
                    for dp in metric.gauge.data_points:
                        metrics.append(
                            MetricIngestItem(
                                timestamp=_ns_to_datetime(dp.time_unix_nano),
                                name=metric.name,
                                metric_type="gauge",
                                value=_number_dp_value(dp),
                                unit=unit,
                                service_name=svc,
                                environment=env,
                                attributes=_kv_list_to_dict(dp.attributes),
                            )
                        )
                elif data_kind == "sum":
                    mtype = "counter" if metric.sum.is_monotonic else "gauge"
                    for dp in metric.sum.data_points:
                        metrics.append(
                            MetricIngestItem(
                                timestamp=_ns_to_datetime(dp.time_unix_nano),
                                name=metric.name,
                                metric_type=mtype,
                                value=_number_dp_value(dp),
                                unit=unit,
                                service_name=svc,
                                environment=env,
                                attributes=_kv_list_to_dict(dp.attributes),
                            )
                        )
                elif data_kind == "histogram":
                    for hdp in metric.histogram.data_points:
                        attrs = _kv_list_to_dict(hdp.attributes)
                        attrs["histogram.count"] = hdp.count
                        attrs["histogram.sum"] = hdp.sum
                        avg_value = hdp.sum / hdp.count if hdp.count > 0 else 0.0
                        metrics.append(
                            MetricIngestItem(
                                timestamp=_ns_to_datetime(hdp.time_unix_nano),
                                name=metric.name,
                                metric_type="histogram",
                                value=float(avg_value),
                                unit=unit,
                                service_name=svc,
                                environment=env,
                                attributes=attrs,
                            )
                        )

    return TelemetryIngestRequest(
        service_name=resolved_default_service,
        environment=resolved_default_env,
        metrics=metrics,
    )


def _convert_logs(
    msg: ExportLogsServiceRequest,
    *,
    default_service: str | None,
    default_env: str | None,
) -> TelemetryIngestRequest:
    logs: list[LogIngestItem] = []
    resolved_default_service = default_service
    resolved_default_env = default_env or "production"

    for rl in msg.resource_logs:
        res_attrs = _kv_list_to_dict(rl.resource.attributes)
        svc = _extract_service_name(res_attrs, default_service)
        env = _extract_environment(res_attrs, default_env)
        if resolved_default_service is None:
            resolved_default_service = svc
            resolved_default_env = env

        for sl in rl.scope_logs:
            for record in sl.log_records:
                body_val = _any_value_to_python(record.body)
                body_text = str(body_val).strip() if body_val is not None else ""
                if not body_text:
                    body_text = record.severity_text.strip() or "(empty log)"

                logs.append(
                    LogIngestItem(
                        timestamp=_ns_to_datetime(
                            record.time_unix_nano or record.observed_time_unix_nano
                        ),
                        severity=_map_log_severity(record.severity_number, record.severity_text),
                        body=body_text,
                        service_name=svc,
                        environment=env,
                        trace_id=record.trace_id.hex() if record.trace_id else None,
                        span_id=record.span_id.hex() if record.span_id else None,
                        attributes=_kv_list_to_dict(record.attributes),
                        resource_attributes=res_attrs,
                    )
                )

    return TelemetryIngestRequest(
        service_name=resolved_default_service,
        environment=resolved_default_env,
        logs=logs,
    )


def parse_otlp_payload(
    signal: OtlpSignal,
    raw_body: bytes,
    *,
    content_type: str | None = None,
    content_encoding: str | None = None,
    default_service_name: str | None = None,
    default_environment: str | None = None,
) -> tuple[TelemetryIngestRequest, bytes, str]:
    """Parse an OTLP/HTTP protobuf or JSON request and return `(ingest_req, ack_bytes, mime)`."""
    msg, is_json = _decode_request_message(
        signal,
        raw_body,
        content_type=content_type,
        content_encoding=content_encoding,
    )

    if isinstance(msg, ExportTraceServiceRequest):
        ingest_req = _convert_traces(
            msg,
            default_service=default_service_name,
            default_env=default_environment,
        )
    elif isinstance(msg, ExportMetricsServiceRequest):
        ingest_req = _convert_metrics(
            msg,
            default_service=default_service_name,
            default_env=default_environment,
        )
    elif isinstance(msg, ExportLogsServiceRequest):
        ingest_req = _convert_logs(
            msg,
            default_service=default_service_name,
            default_env=default_environment,
        )
    else:
        raise TelemetryValidationError(f"Unsupported OTLP signal '{signal}'")

    if is_json:
        return ingest_req, b"{}", "application/json"
    ack_bytes = _RESPONSE_TYPES[signal]().SerializeToString()
    return ingest_req, ack_bytes, "application/x-protobuf"
