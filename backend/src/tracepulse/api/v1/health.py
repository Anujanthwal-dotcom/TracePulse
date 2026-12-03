"""Health and readiness endpoints."""

import asyncio
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Response, status

from tracepulse.api.dependencies.db import get_postgres_client, get_redis_client
from tracepulse.common.redis import RedisClient
from tracepulse.core.constants import SERVICE_NAME
from tracepulse.database.session import PostgresClient
from tracepulse.schemas.common import HealthCheckResponse, ReadinessCheckResponse, ReadinessChecks

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("", response_model=HealthCheckResponse)
async def get_health() -> HealthCheckResponse:
    """Liveness check for the FastAPI process."""
    return HealthCheckResponse(
        status="ok",
        service=SERVICE_NAME,
        timestamp=datetime.now(tz=UTC).isoformat(),
    )


@router.get("/ready", response_model=ReadinessCheckResponse)
async def get_readiness(
    response: Response,
    postgres: PostgresClient = Depends(get_postgres_client),
    redis: RedisClient = Depends(get_redis_client),
) -> ReadinessCheckResponse:
    """Readiness check verifying PostgreSQL and Redis connectivity."""
    postgres_ok, redis_ok = await asyncio.gather(
        postgres.ping(),
        redis.ping(),
    )
    all_healthy = postgres_ok and redis_ok
    if not all_healthy:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return ReadinessCheckResponse(
        status="ok" if all_healthy else "down",
        service=SERVICE_NAME,
        timestamp=datetime.now(tz=UTC).isoformat(),
        checks=ReadinessChecks(
            postgres="up" if postgres_ok else "down",
            redis="up" if redis_ok else "down",
        ),
    )
