"""Shared pytest fixtures for TracePulse FastAPI and worker tests."""

from collections.abc import AsyncIterator

import httpx
import pytest
from sqlalchemy.ext.asyncio import create_async_engine

from tracepulse.common.redis import RedisClient
from tracepulse.config.settings import Settings, load_settings
from tracepulse.database.session import PostgresClient
from tracepulse.main import create_app
from tracepulse.models import Base


class InMemoryRedisStub(RedisClient):
    """Lightweight Redis stub for unit testing readiness without a live Redis server."""

    def __init__(self, settings: Settings, *, healthy: bool = True) -> None:
        super().__init__(settings)
        self._healthy = healthy

    async def ping(self, timeout_seconds: float = 2.0) -> bool:
        return self._healthy

    async def close(self) -> None:
        return None


@pytest.fixture
def test_settings() -> Settings:
    return load_settings(
        app_env="test",
        ai_provider="none",
        jwt_access_secret="test-access-secret-key-at-least-32-chars",
        jwt_refresh_secret="test-refresh-secret-key-at-least-32-chars",
    )


@pytest.fixture
async def postgres_client(test_settings: Settings) -> AsyncIterator[PostgresClient]:
    async_engine = create_async_engine("sqlite+aiosqlite:///:memory:", echo=False)
    async with async_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    client = PostgresClient(test_settings, async_engine=async_engine)
    try:
        yield client
    finally:
        await client.async_dispose()


@pytest.fixture
async def api_client(
    test_settings: Settings,
    postgres_client: PostgresClient,
) -> AsyncIterator[httpx.AsyncClient]:
    app = create_app(
        test_settings,
        postgres_client=postgres_client,
        redis_client=InMemoryRedisStub(test_settings, healthy=True),
    )
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            yield client
