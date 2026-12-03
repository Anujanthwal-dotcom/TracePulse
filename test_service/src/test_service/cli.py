"""CLI entrypoint for the TracePulse OpenTelemetry load generator."""

import argparse
import os
import sys
from pathlib import Path

from test_service.loadgen import LoadTestConfig, run_load_test

_PROJECT_ROOT = Path(__file__).resolve().parents[2]


def load_env_file(env_path: Path | None = None) -> None:
    """Load key=value pairs from `.env` without overriding existing environment variables."""
    candidates = (
        [env_path]
        if env_path is not None
        else [_PROJECT_ROOT / ".env", Path.cwd() / ".env"]
    )
    seen: set[Path] = set()
    for candidate in candidates:
        if candidate is None:
            continue
        resolved = candidate.resolve()
        if resolved in seen or not resolved.is_file():
            continue
        seen.add(resolved)
        for raw_line in resolved.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
                value = value[1:-1]
            if key:
                os.environ.setdefault(key, value)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="tracepulse-loadgen",
        description="Send concurrent OpenTelemetry traces, metrics, and logs to TracePulse.",
    )
    parser.add_argument(
        "--env-file",
        type=Path,
        default=None,
        help="Optional path to a .env file (default: test_service/.env)",
    )
    parser.add_argument(
        "--endpoint",
        default=os.getenv("TRACEPULSE_OTLP_ENDPOINT", "http://localhost:8000"),
        help="TracePulse OTLP base URL (default: http://localhost:8000)",
    )
    parser.add_argument(
        "--api-key",
        default=os.getenv("TRACEPULSE_API_KEY", ""),
        help="Ingestion API key issued for the registered service (or TRACEPULSE_API_KEY)",
    )
    parser.add_argument(
        "--service-name",
        default=os.getenv("OTEL_SERVICE_NAME", "checkout-api"),
        help="OpenTelemetry service.name attribute (default: checkout-api)",
    )
    parser.add_argument(
        "--environment",
        default=os.getenv("TRACEPULSE_ENVIRONMENT", "production"),
        help="Deployment environment name (default: production)",
    )
    parser.add_argument(
        "--requests",
        type=int,
        default=int(os.getenv("TRACEPULSE_REQUESTS", "50")),
        help="Total simulated requests to send (ignored when --duration is set, default: 50)",
    )
    parser.add_argument(
        "--duration",
        type=float,
        default=None,
        help="Optional duration in seconds to run continuous load instead of fixed request count",
    )
    parser.add_argument(
        "--concurrency",
        type=int,
        default=int(os.getenv("TRACEPULSE_CONCURRENCY", "4")),
        help="Number of concurrent worker threads (default: 4)",
    )
    parser.add_argument(
        "--error-rate",
        type=float,
        default=float(os.getenv("TRACEPULSE_ERROR_RATE", "0.1")),
        help="Fraction of requests that fail with ERROR spans and logs (0.0-1.0, default: 0.1)",
    )
    parser.add_argument(
        "--delay-ms",
        type=float,
        default=float(os.getenv("TRACEPULSE_DELAY_MS", "10.0")),
        help="Pause between requests per worker thread in milliseconds (default: 10)",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    pre_parser = argparse.ArgumentParser(add_help=False)
    pre_parser.add_argument("--env-file", type=Path, default=None)
    pre_args, _ = pre_parser.parse_known_args(argv)
    load_env_file(pre_args.env_file)

    parser = build_parser()
    args = parser.parse_args(argv)

    if not args.api_key or not args.api_key.strip():
        parser.error("--api-key (or TRACEPULSE_API_KEY in test_service/.env) is required")

    if not 0.0 <= args.error_rate <= 1.0:
        parser.error("--error-rate must be between 0.0 and 1.0")

    config = LoadTestConfig(
        endpoint=args.endpoint,
        api_key=args.api_key.strip(),
        service_name=args.service_name,
        environment=args.environment,
        requests=args.requests,
        duration_seconds=args.duration,
        concurrency=args.concurrency,
        error_rate=args.error_rate,
        delay_ms=args.delay_ms,
    )
    print(
        f"Streaming OpenTelemetry load to {config.endpoint} "
        f"as service='{config.service_name}' ({config.environment})..."
    )
    summary = run_load_test(config)
    print(
        "Load test complete: "
        f"requests={summary.total_requests} errors={summary.error_count} "
        f"avg_latency={summary.avg_latency_ms}ms elapsed={summary.elapsed_seconds}s "
        f"throughput={summary.requests_per_second} req/s"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
