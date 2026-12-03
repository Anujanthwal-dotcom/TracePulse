"""Redis client helper and healthcheck adapter."""

import asyncio
from typing import Any

from redis.asyncio import Redis
from redis.exceptions import RedisError

from tracepulse.config.settings import Settings
from tracepulse.core.exceptions import MessagingError


class RedisClient:
    """Async Redis client lifecycle wrapper for caching, rate-limiting, and ARQ queues."""

    def __init__(self, settings: Settings, *, client: Redis | None = None) -> None:
        self._settings = settings
        self._client = client
        self._owns_client = client is None

    @property
    def client(self) -> Redis:
        if self._client is None:
            self._client = Redis.from_url(self._settings.redis_dsn, decode_responses=False)
        return self._client

    async def ping(self, timeout_seconds: float = 2.0) -> bool:
        try:
            async with asyncio.timeout(timeout_seconds):
                result: Any = await self.client.ping()
                return bool(result)
        except TimeoutError, RedisError, OSError:
            return False

    async def set_json_value(self, key: str, value: str, *, ttl_seconds: int = 300) -> None:
        try:
            await self.client.set(key, value, ex=ttl_seconds)
        except RedisError as exc:
            raise MessagingError("Failed writing cache entry to Redis", cause=exc) from exc

    async def close(self) -> None:
        if self._client is not None and self._owns_client:
            await self._client.aclose()
            self._client = None
