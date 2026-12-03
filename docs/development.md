# Local Development Guide

## Prerequisites

- **Node.js** >= 22 and **pnpm** >= 10 (frontend)
- **uv** (Python 3.15 toolchain & dependency management)
- **Docker & Docker Compose** (PostgreSQL, Redis, MinIO)

## 1. Environment Setup

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

## 2. Start Shared Infrastructure

```bash
pnpm infra:up
docker compose ps
```

## 3. Install Dependencies & Run Migrations

```bash
pnpm install
pnpm install:web
pnpm py:sync
pnpm py:migrate
```

## 4. Run Applications

```bash
# Start infra + apply migrations + run API, worker, and frontend concurrently
pnpm dev

# Run API, worker, and frontend concurrently when infra is already running
pnpm dev:app

# Or run individual services separately:
# FastAPI backend (http://localhost:8000/api/v1/docs)
pnpm dev:api

# ARQ background worker
pnpm dev:worker

# React frontend (http://localhost:5173)
pnpm dev:web
```

## 5. Verification

```bash
# Frontend
pnpm build
pnpm typecheck
pnpm lint
pnpm test

# Python backend
pnpm py:lint
pnpm py:format:check
pnpm py:typecheck
pnpm py:test
```
