# TracePulse Backend

Unified Python 3.15 FastAPI API and ARQ background worker for TracePulse.

## Commands

```bash
# Sync dependencies
uv sync --directory backend

# Run FastAPI development server
uv run --directory backend uvicorn tracepulse.main:app --reload --port 8000

# Run ARQ background worker
uv run --directory backend tracepulse-worker

# Run Alembic migrations
uv run --directory backend alembic upgrade head

# Lint & test
uv run --directory backend ruff check .
uv run --directory backend pytest
```
