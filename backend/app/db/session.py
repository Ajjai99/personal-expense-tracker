"""Database engine and per-request sessions (SQLAlchemy 2.x, async, asyncpg)."""

from collections.abc import AsyncIterator
from functools import lru_cache

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import get_settings


@lru_cache
def get_engine() -> AsyncEngine:
    """One connection pool per process, created on first use."""
    settings = get_settings()
    return create_async_engine(
        settings.database_url,
        # Checks connections before use, so restarts/failovers don't surface as errors.
        pool_pre_ping=True,
        connect_args={"ssl": "require"} if settings.database_ssl else {},
    )


@lru_cache
def get_sessionmaker() -> async_sessionmaker[AsyncSession]:
    # expire_on_commit=False lets routes read attributes after commit without reloading.
    return async_sessionmaker(get_engine(), expire_on_commit=False)


async def get_session() -> AsyncIterator[AsyncSession]:
    """FastAPI dependency: one session per request, always closed afterwards.

    Services commit explicitly; anything not committed is rolled back on close.
    """
    async with get_sessionmaker()() as session:
        yield session
