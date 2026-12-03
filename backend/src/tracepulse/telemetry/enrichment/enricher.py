"""Telemetry enrichment adding derived observability context and error markers."""

from tracepulse.models.telemetry import LogRecord, TraceSpan


def enrich_log_record(record: LogRecord) -> LogRecord:
    """Enrich log attributes with normalized severity flags and trace correlation hints."""
    attrs = dict(record.attributes or {})
    attrs.setdefault("is_error", record.severity in {"ERROR", "FATAL"})
    attrs.setdefault("has_trace_context", bool(record.trace_id))
    record.attributes = attrs
    return record


def enrich_trace_span(span: TraceSpan) -> TraceSpan:
    """Enrich trace span attributes with latency tier classification."""
    attrs = dict(span.attributes or {})
    attrs.setdefault("is_error", span.status_code == "ERROR")
    if span.duration_ms >= 1000:
        attrs.setdefault("latency_tier", "slow")
    elif span.duration_ms >= 250:
        attrs.setdefault("latency_tier", "moderate")
    else:
        attrs.setdefault("latency_tier", "fast")
    span.attributes = attrs
    return span
