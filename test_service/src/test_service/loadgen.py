"""Concurrent OpenTelemetry load generator simulating realistic service traffic."""

import random
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass

from opentelemetry.trace import SpanKind, Status, StatusCode

from test_service.telemetry import TelemetryProviders, build_telemetry_providers

_OPERATIONS: tuple[tuple[str, str, str], ...] = (
    ("GET /orders", "SELECT orders", "/orders"),
    ("POST /checkout", "POST payment-gateway", "/checkout"),
    ("GET /inventory/{id}", "SELECT inventory", "/inventory/item-42"),
    ("POST /payments/authorize", "POST card-processor", "/payments/authorize"),
    ("GET /users/profile", "GET redis.session", "/users/profile"),
)


@dataclass(slots=True)
class LoadTestConfig:
    endpoint: str
    api_key: str
    service_name: str
    environment: str = "production"
    requests: int = 50
    duration_seconds: float | None = None
    concurrency: int = 4
    error_rate: float = 0.1
    min_latency_ms: float = 8.0
    max_latency_ms: float = 120.0
    delay_ms: float = 10.0


@dataclass(slots=True)
class LoadTestSummary:
    service_name: str
    environment: str
    total_requests: int
    error_count: int
    avg_latency_ms: float
    elapsed_seconds: float
    requests_per_second: float


def run_load_test(
    config: LoadTestConfig,
    *,
    providers: TelemetryProviders | None = None,
) -> LoadTestSummary:
    """Execute concurrent OpenTelemetry traffic and flush spans, metrics, and logs."""
    owns_providers = providers is None
    active_providers = providers or build_telemetry_providers(
        endpoint=config.endpoint,
        api_key=config.api_key,
        service_name=config.service_name,
        environment=config.environment,
    )

    req_counter = active_providers.meter.create_counter(
        name="http.server.requests",
        unit="1",
        description="Total simulated HTTP requests processed",
    )
    duration_hist = active_providers.meter.create_histogram(
        name="http.server.request.duration",
        unit="ms",
        description="Simulated HTTP request duration in milliseconds",
    )
    active_db_conns = active_providers.meter.create_up_down_counter(
        name="db.client.connections.active",
        unit="1",
        description="Active simulated database connections",
    )

    lock = threading.Lock()
    stats = {"count": 0, "errors": 0, "latency_sum_ms": 0.0}
    deadline = (
        time.monotonic() + config.duration_seconds
        if config.duration_seconds is not None and config.duration_seconds > 0
        else None
    )

    def simulate_one(index: int) -> None:
        rng = random.Random(f"{config.service_name}-{index}-{time.time_ns()}")
        operation, downstream_op, target = rng.choice(_OPERATIONS)
        is_error = rng.random() < config.error_rate

        base_ms = rng.uniform(config.min_latency_ms, config.max_latency_ms)
        total_ms = base_ms * (2.5 if is_error else 1.0)
        child_ms = total_ms * rng.uniform(0.35, 0.7)

        with active_providers.tracer.start_as_current_span(
            operation,
            kind=SpanKind.SERVER,
            attributes={
                "http.request.method": operation.split(" ", 1)[0],
                "url.path": target,
                "service.instance": (
                    f"{config.service_name}-pod-{index % max(1, config.concurrency)}"
                ),
            },
        ) as parent_span:
            active_db_conns.add(1, {"db.system": "postgresql"})
            try:
                with active_providers.tracer.start_as_current_span(
                    downstream_op,
                    kind=SpanKind.CLIENT,
                    attributes={"db.system": "postgresql", "peer.service": "postgres-primary"},
                ) as child_span:
                    time.sleep(child_ms / 1000.0)
                    if is_error:
                        child_span.set_status(
                            Status(StatusCode.ERROR, "Upstream dependency failed")
                        )

                remaining_ms = max(0.0, total_ms - child_ms)
                if remaining_ms > 0:
                    time.sleep(remaining_ms / 1000.0)

                status_code = 502 if is_error else 200
                parent_span.set_attribute("http.response.status_code", status_code)

                if is_error:
                    parent_span.set_status(Status(StatusCode.ERROR, f"HTTP {status_code} failure"))
                    active_providers.logger.error(
                        "Request %s failed with status=%d after %.1fms",
                        operation,
                        status_code,
                        total_ms,
                        extra={"http.route": target, "status_code": status_code},
                    )
                elif total_ms >= config.max_latency_ms * 0.85:
                    active_providers.logger.warning(
                        "Slow request %s completed in %.1fms",
                        operation,
                        total_ms,
                        extra={"http.route": target, "status_code": status_code},
                    )
                else:
                    active_providers.logger.info(
                        "Handled %s status=%d duration=%.1fms",
                        operation,
                        status_code,
                        total_ms,
                        extra={"http.route": target, "status_code": status_code},
                    )

                metric_attrs = {"http.route": target, "http.status_code": status_code}
                req_counter.add(1, metric_attrs)
                duration_hist.record(round(total_ms, 2), metric_attrs)
            finally:
                active_db_conns.add(-1, {"db.system": "postgresql"})

        with lock:
            stats["count"] += 1
            stats["latency_sum_ms"] += total_ms
            if is_error:
                stats["errors"] += 1

        if config.delay_ms > 0:
            time.sleep(config.delay_ms / 1000.0)

    start_ts = time.monotonic()
    try:
        with ThreadPoolExecutor(max_workers=max(1, config.concurrency)) as pool:
            if deadline is not None:
                futures = []
                idx = 0
                while time.monotonic() < deadline:
                    futures.append(pool.submit(simulate_one, idx))
                    idx += 1
                    if len(futures) >= config.concurrency * 4:
                        for fut in futures:
                            fut.result()
                        futures.clear()
                for fut in futures:
                    fut.result()
            else:
                futures = [pool.submit(simulate_one, i) for i in range(max(1, config.requests))]
                for fut in futures:
                    fut.result()

        active_providers.flush()
    finally:
        if owns_providers:
            active_providers.shutdown()

    elapsed = max(0.001, time.monotonic() - start_ts)
    total = int(stats["count"])
    return LoadTestSummary(
        service_name=config.service_name,
        environment=config.environment,
        total_requests=total,
        error_count=int(stats["errors"]),
        avg_latency_ms=round(stats["latency_sum_ms"] / total, 2) if total > 0 else 0.0,
        elapsed_seconds=round(elapsed, 2),
        requests_per_second=round(total / elapsed, 2),
    )
