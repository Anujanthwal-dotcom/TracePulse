#!/usr/bin/env bash
set -euo pipefail

echo "==> Checking TracePulse frontend..."
pnpm --dir frontend build
pnpm --dir frontend typecheck
pnpm --dir frontend lint
pnpm --dir frontend test

echo "==> Checking TracePulse Python backend (FastAPI + ARQ worker)..."
uv run --no-sync --directory backend ruff check .
uv run --no-sync --directory backend ruff format --check .
uv run --no-sync --directory backend mypy src
uv run --no-sync --directory backend pytest
uv run --no-sync --directory backend python -c "import tracepulse; from tracepulse.main import app; from tracepulse.workers.worker import WorkerSettings; print('Imported tracepulse', tracepulse.__version__, len(app.routes), len(WorkerSettings.functions))"

echo "All project checks passed."
