# syntax=docker/dockerfile:1

FROM ghcr.io/astral-sh/uv:bookworm-slim AS builder

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_INSTALL_DIR=/opt/python

WORKDIR /app

COPY .python-version pyproject.toml uv.lock README.md ./
RUN uv python install && \
    uv sync --frozen --no-dev --no-install-project

COPY src/ ./src/
RUN uv sync --frozen --no-dev --no-editable


FROM debian:bookworm-slim AS runtime

RUN apt-get update && \
    apt-get install -y --no-install-recommends ca-certificates && \
    rm -rf /var/lib/apt/lists/* && \
    groupadd --gid 10001 tracepulse && \
    useradd --uid 10001 --gid 10001 --create-home --shell /usr/sbin/nologin tracepulse

COPY --from=builder /opt/python /opt/python
COPY --from=builder --chown=tracepulse:tracepulse /app/.venv /app/.venv

ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    APP_ENV=production

USER tracepulse
WORKDIR /app

STOPSIGNAL SIGTERM

CMD ["uvicorn", "tracepulse.main:app", "--host", "0.0.0.0", "--port", "8000"]
