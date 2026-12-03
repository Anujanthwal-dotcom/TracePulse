# TracePulse Architecture

## Overview

TracePulse uses a unified Python backend ecosystem paired with a React + TypeScript frontend:

- **`backend/` (`tracepulse`, Python 3.15 + FastAPI + ARQ + uv):**
  - **FastAPI API (`tracepulse.main:app`):** Single primary REST API for authentication, organizations, projects, applications, API keys, OpenTelemetry ingestion, logs/metrics/traces querying, service health, alerts, incidents, and AI investigations.
  - **Python Processing Engine & ARQ Worker (`tracepulse.workers.worker`):** Asynchronous Redis-backed background worker handling OpenTelemetry normalization, enrichment, Polars aggregation, anomaly detection, and grounded AI root-cause investigation.
  - **Database & Storage:** PostgreSQL (SQLAlchemy 2.x async + Alembic), Redis (ARQ task queue & caching), and MinIO (S3-compatible raw/processed telemetry archive).
- **`frontend/` (React + Vite + TypeScript):** Frontend observability dashboard communicating exclusively with FastAPI `/api/v1`.
- **`infrastructure/` & `docker-compose.yml`:** Shared PostgreSQL, Redis, and MinIO backing services.

## Telemetry Flow

```text
Instrumented Applications (OpenTelemetry SDKs)
   -> FastAPI Ingestion API (/api/v1/telemetry/ingest)
   -> MinIO Raw Archive + Redis ARQ Queue
   -> Python Background Worker (Normalization, Enrichment, Polars Aggregation)
   -> PostgreSQL (Logs, Metrics, Spans, Service Health Snapshots)
   -> FastAPI Query & AI Investigation APIs
   -> React Dashboard
```
