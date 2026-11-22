import logging
from pathlib import Path
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings

logger = logging.getLogger(__name__)

db_url = settings.DATABASE_URL
engine_args = {}

if db_url.startswith("sqlite"):
    engine_args["connect_args"] = {"check_same_thread": False}
    # Normalize relative path to absolute so CLI / tests work from any cwd
    if "///./" in db_url or ":///" in db_url:
        raw_path = db_url.split("sqlite+aiosqlite:///")[-1].lstrip("./")
        backend_dir = Path(__file__).resolve().parent.parent.parent
        if raw_path.startswith("backend/"):
            raw_path = raw_path[len("backend/"):]
        abs_path = (backend_dir / raw_path).resolve()
        db_url = f"sqlite+aiosqlite:///{abs_path.as_posix()}"
else:
    engine_args["pool_pre_ping"] = True
    engine_args["pool_size"] = 10
    engine_args["max_overflow"] = 20

async_engine = create_async_engine(
    db_url,
    echo=settings.DEBUG and settings.ENVIRONMENT == "development",
    **engine_args,
)

AsyncSessionLocal = async_sessionmaker(
    bind=async_engine,
    class_=AsyncSession,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency that yields an active async database session."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
