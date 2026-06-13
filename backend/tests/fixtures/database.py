"""Database fixtures with savepoint-based test isolation.

Adapted from sloopquest. Pear has NO organization concept, so the org GUC is
dropped — only `app.user_id` / `app.is_system_mode` are set. Each test runs
inside a SAVEPOINT on a connection that never commits; teardown rolls it back,
leaving the schema clean (faster than truncating and avoids migration-state
pollution).
"""

import os
import subprocess
from collections.abc import AsyncGenerator
from pathlib import Path
from uuid import uuid4

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.config import TestConfig

_BACKEND_DIR = Path(__file__).parent.parent.parent


def _admin_sync_url(test_config: TestConfig) -> str:
    """ADMIN_DB_URL is the bare `postgresql://` URL; pin psycopg v3 for SQLAlchemy."""
    return test_config.ADMIN_DB_URL.replace("postgresql://", "postgresql+psycopg://", 1)


def _reset_schema(conn) -> None:
    # Recreate public schema and ensure the `authenticated` role exists — the
    # request/test transaction does `SET LOCAL role = authenticated` (RLS floor).
    conn.execute(text("DROP SCHEMA IF EXISTS public CASCADE"))
    conn.execute(text("CREATE SCHEMA public"))
    conn.execute(text("GRANT ALL ON SCHEMA public TO postgres"))
    conn.execute(text("GRANT ALL ON SCHEMA public TO public"))
    conn.execute(
        text(
            "DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='authenticated') "
            "THEN CREATE ROLE authenticated NOLOGIN; END IF; END $$;"
        )
    )
    conn.execute(text("GRANT authenticated TO postgres"))
    conn.execute(text("GRANT ALL ON SCHEMA public TO authenticated"))


@pytest.fixture(scope="session")
def test_config() -> TestConfig:
    return TestConfig()


@pytest.fixture(scope="session")
def test_engine(test_config: TestConfig):
    return create_async_engine(test_config.ASYNC_DATABASE_URL, echo=False, poolclass=NullPool)


@pytest.fixture(scope="session")
def setup_database(test_engine, test_config: TestConfig):
    """Drop schema, run Alembic migrations, yield, then clean up."""
    admin_engine = create_engine(_admin_sync_url(test_config), poolclass=NullPool)

    with admin_engine.begin() as conn:
        _reset_schema(conn)

    result = subprocess.run(
        ["uv", "run", "alembic", "upgrade", "head"],
        cwd=_BACKEND_DIR,
        capture_output=True,
        text=True,
        env={**os.environ, "ENV": "testing"},
    )
    if result.returncode != 0:
        raise RuntimeError(f"Alembic migration failed:\n{result.stdout}\n{result.stderr}")

    yield

    with admin_engine.begin() as conn:
        conn.execute(text("DROP SCHEMA IF EXISTS public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
        conn.execute(text("GRANT ALL ON SCHEMA public TO postgres"))
        conn.execute(text("GRANT ALL ON SCHEMA public TO public"))
    admin_engine.dispose()


@pytest.fixture
async def db_session(test_engine, setup_database) -> AsyncGenerator[AsyncSession]:
    """Function-scoped session in system mode for fixture creation.

    Each test runs inside a SAVEPOINT. The outer transaction is never committed —
    it rolls back at the end of the test, undoing all changes. System mode
    bypasses RLS so factories/fixtures can seed data freely.
    """
    connection = await test_engine.connect()
    transaction = await connection.begin()

    await connection.execute(text("SET LOCAL app.is_system_mode = true"))

    session = async_sessionmaker(
        bind=connection,
        expire_on_commit=False,
        autoflush=False,
        join_transaction_mode="create_savepoint",
    )()

    try:
        yield session
    finally:
        await session.close()
        await transaction.rollback()
        await connection.close()


@pytest.fixture
def user_id() -> str:
    """A stable random user id (UUID str) for RLS-scoped fixtures."""
    return str(uuid4())


@pytest.fixture
async def transaction(db_session: AsyncSession, user_id: str) -> AsyncGenerator[AsyncSession]:
    """Session with RLS enforced for `user_id`.

    Use instead of `db_session` to test user-scoped queries. Seed fixtures via
    `db_session` (system mode) before this takes effect.
    """
    await db_session.execute(text(f"SET LOCAL app.user_id = '{user_id}'"))
    await db_session.execute(text("SET LOCAL app.is_system_mode = false"))
    yield db_session
