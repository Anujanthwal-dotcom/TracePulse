"""PostgreSQL session and transaction management."""

import asyncio
from collections.abc import AsyncIterator, Iterator
from contextlib import asynccontextmanager, contextmanager

from sqlalchemy import Engine, text
from sqlalchemy.exc import IntegrityError, OperationalError, SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import Session, sessionmaker

from tracepulse.config.settings import Settings
from tracepulse.core.exceptions import StorageError
from tracepulse.database.engine import create_async_db_engine, create_sync_db_engine


class PostgresClient:
    """Connection-pooled PostgreSQL infrastructure adapter."""

    def __init__(
        self,
        settings: Settings,
        *,
        sync_engine: Engine | None = None,
        async_engine: AsyncEngine | None = None,
    ) -> None:
        self._settings = settings
        self._sync_engine = sync_engine
        self._async_engine = async_engine
        self._sync_session_factory: sessionmaker[Session] | None = (
            sessionmaker(bind=sync_engine, expire_on_commit=False)
            if sync_engine is not None
            else None
        )
        self._async_session_factory: async_sessionmaker[AsyncSession] | None = (
            async_sessionmaker(bind=async_engine, expire_on_commit=False)
            if async_engine is not None
            else None
        )

    @property
    def sync_engine(self) -> Engine:
        if self._sync_engine is None:
            self._sync_engine = create_sync_db_engine(self._settings)
            self._sync_session_factory = sessionmaker(
                bind=self._sync_engine,
                expire_on_commit=False,
            )
        return self._sync_engine

    @property
    def async_engine(self) -> AsyncEngine:
        if self._async_engine is None:
            self._async_engine = create_async_db_engine(self._settings)
            self._async_session_factory = async_sessionmaker(
                bind=self._async_engine,
                expire_on_commit=False,
            )
        return self._async_engine

    @contextmanager
    def session_scope(self) -> Iterator[Session]:
        _ = self.sync_engine
        assert self._sync_session_factory is not None
        session = self._sync_session_factory()
        try:
            yield session
            session.commit()
        except IntegrityError as exc:
            session.rollback()
            raise StorageError("Database integrity error", retryable=False, cause=exc) from exc
        except OperationalError as exc:
            session.rollback()
            raise StorageError("Database operational error", retryable=True, cause=exc) from exc
        except SQLAlchemyError as exc:
            session.rollback()
            raise StorageError("Database transaction error", retryable=False, cause=exc) from exc
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    @asynccontextmanager
    async def async_session_scope(self) -> AsyncIterator[AsyncSession]:
        _ = self.async_engine
        assert self._async_session_factory is not None
        async with self._async_session_factory() as session:
            try:
                yield session
                await session.commit()
            except IntegrityError as exc:
                await session.rollback()
                raise StorageError("Database integrity error", retryable=False, cause=exc) from exc
            except OperationalError as exc:
                await session.rollback()
                raise StorageError("Database operational error", retryable=True, cause=exc) from exc
            except SQLAlchemyError as exc:
                await session.rollback()
                raise StorageError(
                    "Database transaction error",
                    retryable=False,
                    cause=exc,
                ) from exc
            except Exception:
                await session.rollback()
                raise

    async def ping(self, timeout_seconds: float = 2.0) -> bool:
        try:
            async with asyncio.timeout(timeout_seconds):
                async with self.async_session_scope() as session:
                    result = (await session.execute(text("SELECT 1"))).scalar_one()
                    return bool(result == 1)
        except Exception:
            return False

    def dispose(self) -> None:
        if self._sync_engine is not None:
            self._sync_engine.dispose()

    async def async_dispose(self) -> None:
        if self._async_engine is not None:
            await self._async_engine.dispose()
