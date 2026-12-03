"""FastAPI infrastructure dependencies for DB, Redis, MinIO, ARQ, and Settings."""

from collections.abc import AsyncIterator
from typing import cast

from arq.connections import ArqRedis
from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from tracepulse.common.redis import RedisClient
from tracepulse.common.storage import ObjectStorageProtocol
from tracepulse.config.settings import Settings
from tracepulse.database.session import PostgresClient


def get_app_settings(request: Request) -> Settings:
    return cast(Settings, request.app.state.settings)


def get_postgres_client(request: Request) -> PostgresClient:
    return cast(PostgresClient, request.app.state.postgres)


def get_redis_client(request: Request) -> RedisClient:
    return cast(RedisClient, request.app.state.redis)


def get_object_storage(request: Request) -> ObjectStorageProtocol | None:
    return cast(ObjectStorageProtocol | None, getattr(request.app.state, "storage", None))


def get_arq_pool(request: Request) -> ArqRedis | None:
    return cast(ArqRedis | None, getattr(request.app.state, "arq_pool", None))


async def get_db_session(
    postgres: PostgresClient = Depends(get_postgres_client),
) -> AsyncIterator[AsyncSession]:
    async with postgres.async_session_scope() as session:
        yield session
