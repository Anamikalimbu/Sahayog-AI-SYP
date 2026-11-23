import asyncio
import os
from typing import AsyncGenerator
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from argon2 import PasswordHasher

TEST_DB_PATH = "test_sahayog.db"
TEST_DB_URL = f"sqlite+aiosqlite:///{TEST_DB_PATH}"

os.environ["DATABASE_URL"] = TEST_DB_URL
os.environ["ENVIRONMENT"] = "testing"
os.environ["DEBUG"] = "true"

from app.core.config import settings
settings.DATABASE_URL = TEST_DB_URL
settings.ENVIRONMENT = "testing"
settings.DEBUG = True

# Use a cheap Argon2 hasher for fast test seeding (not secure — test-only)
import app.core.security as _sec
_fast_ph = PasswordHasher(time_cost=1, memory_cost=8, parallelism=1, hash_len=16, salt_len=8)
_sec.ph = _fast_ph

from app.main import app
from app.db.base import Base
from app.db.session import get_db
from app.seed.seed import seed_database

test_engine = create_async_engine(
    TEST_DB_URL,
    connect_args={"check_same_thread": False},
    future=True
)
TestAsyncSessionLocal = async_sessionmaker(
    bind=test_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False
)

_db_initialized = False


@pytest_asyncio.fixture(scope="function")
async def setup_test_database():
    """Seed the test DB once per process; only for tests that require a test client/DB."""
    global _db_initialized

    if not _db_initialized:
        if os.path.exists(TEST_DB_PATH):
            try:
                os.remove(TEST_DB_PATH)
            except OSError:
                pass

        async with test_engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        import app.seed.seed as seed_mod
        original_session = seed_mod.AsyncSessionLocal
        seed_mod.AsyncSessionLocal = TestAsyncSessionLocal
        await seed_database()
        seed_mod.AsyncSessionLocal = original_session
        _db_initialized = True

    yield


@pytest_asyncio.fixture(scope="function")
async def client(setup_test_database) -> AsyncGenerator[AsyncClient, None]:
    async def override_get_db():
        async with TestAsyncSessionLocal() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac

    app.dependency_overrides.clear()
