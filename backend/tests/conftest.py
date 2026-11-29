"""Test setup: a real PostgreSQL test database (no mocks), wiped between tests.

Needs the Docker database running (`docker compose up -d db`). The test
database `<POSTGRES_DB>_test` is created automatically on first start.
Credentials come from TEST_DATABASE_URL, or else from the repo's `.env`.
"""

import os
from collections.abc import AsyncIterator
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

REPO_ROOT = Path(__file__).resolve().parents[2]


def _test_database_url() -> str:
    if url := os.environ.get("TEST_DATABASE_URL"):
        return url
    env: dict[str, str] = {}
    env_file = REPO_ROOT / ".env"
    if env_file.exists():
        for line in env_file.read_text().splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                key, _, value = line.partition("=")
                env[key.strip()] = value.strip()
    user = env.get("POSTGRES_USER", "expense")
    password = env.get("POSTGRES_PASSWORD", "")
    database = env.get("POSTGRES_DB", "expense_tracker")
    return f"postgresql+asyncpg://{user}:{password}@localhost:5432/{database}_test"


# Must be set before the app (and its cached settings) are imported.
os.environ["ENVIRONMENT"] = "test"
os.environ["DATABASE_URL"] = _test_database_url()
os.environ["JWT_SECRET"] = "test-secret-that-is-at-least-32-characters-long"
os.environ["CORS_ORIGINS"] = ""

from sqlalchemy import text  # noqa: E402

from app.db.session import get_engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Base  # noqa: E402

PASSWORD = "correct-horse-battery"


@pytest.fixture(scope="session", autouse=True)
async def database() -> AsyncIterator[None]:
    """Creates the schema once for the whole run, and drops it at the end."""
    engine = get_engine()
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all)
        await connection.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest.fixture(autouse=True)
async def clean_tables() -> AsyncIterator[None]:
    """Every test starts with empty tables."""
    yield
    tables = ", ".join(table.name for table in Base.metadata.sorted_tables)
    async with get_engine().begin() as connection:
        await connection.execute(text(f"TRUNCATE {tables} CASCADE"))


@pytest.fixture
async def client() -> AsyncIterator[AsyncClient]:
    """HTTP client that calls the app in-process (no server needed)."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as http:
        yield http


async def register_user(
    client: AsyncClient, email: str = "ajjai@example.com", name: str = "Ajjai"
) -> dict:
    """Registers a user and returns the JSON body (tokens + user)."""
    response = await client.post(
        "/api/v1/auth/register", json={"name": name, "email": email, "password": PASSWORD}
    )
    assert response.status_code == 201, response.text
    return response.json()


def bearer(auth: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {auth['accessToken']}"}


@pytest.fixture
async def auth(client: AsyncClient) -> dict:
    """A freshly registered user."""
    return await register_user(client)
