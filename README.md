# TracePulse

AI-powered application observability and incident intelligence platform.

## Repository Structure

```text
tracepulse/
├── backend/                 # Python 3.15 FastAPI API, telemetry processing & ARQ worker
├── frontend/                # React + TypeScript + Vite frontend
├── infrastructure/
│   ├── docker/              # Container build assets
│   ├── postgres/            # PostgreSQL init scripts
│   ├── redis/               # Redis configuration docs
│   └── minio/               # MinIO object storage docs
├── scripts/                 # Project coordination and verification scripts
├── docs/                    # Architecture and development guides
├── docker-compose.yml       # Local PostgreSQL, Redis, and MinIO services
└── package.json             # Root coordinator scripts (backend, frontend, infra)
```

## Quick Start

1. **Configure environment variables:**
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

2. **Install root coordinator, frontend, and backend dependencies:**
   ```bash
   pnpm install
   pnpm install:web
   pnpm py:sync
   ```

3. **Start infrastructure, migrate, and run backend + frontend:**
   ```bash
   pnpm dev
   ```

   Or run individual components:
   ```bash
   pnpm infra:up
   pnpm py:migrate
   pnpm dev:api      # FastAPI backend on http://localhost:8000/api/v1
   pnpm dev:worker   # ARQ background telemetry & AI worker
   pnpm dev:web      # React frontend on http://localhost:5173
   ```

See [docs/architecture.md](docs/architecture.md) and [docs/development.md](docs/development.md) for full details.
