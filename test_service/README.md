# TracePulse OTLP Load Generator (`test_service`)

A standalone `uv` Python project using the official **OpenTelemetry Python SDK** (`opentelemetry-sdk` + `opentelemetry-exporter-otlp-proto-http`) to stream traces, metrics, and correlated logs to TracePulse over OTLP/HTTP protobuf.

## Setup

1. Install dependencies:

```bash
uv sync --directory test_service
```

2. Configure [`.env`](file:///home/anuj/Desktop/origin/Coding/My_Projects/RESUME/MarketPulse/test_service/.env) (copied from [`.env.example`](file:///home/anuj/Desktop/origin/Coding/My_Projects/RESUME/MarketPulse/test_service/.env.example)) with your service's issued API key and name:

```env
TRACEPULSE_OTLP_ENDPOINT=http://localhost:8000
TRACEPULSE_API_KEY=tp_live_your_key_here
OTEL_SERVICE_NAME=checkout-api
TRACEPULSE_ENVIRONMENT=production
TRACEPULSE_REQUESTS=50
TRACEPULSE_CONCURRENCY=4
TRACEPULSE_ERROR_RATE=0.1
TRACEPULSE_DELAY_MS=10.0
```

## Quick Start

Once `TRACEPULSE_API_KEY` is set in `test_service/.env`, run:

```bash
uv run --directory test_service tracepulse-loadgen
```

Or override any setting on the command line:

```bash
uv run --directory test_service tracepulse-loadgen \
  --api-key tp_live_your_key_here \
  --service-name checkout-api \
  --environment production \
  --requests 100 \
  --concurrency 4 \
  --error-rate 0.12
```
