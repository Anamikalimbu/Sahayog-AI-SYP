import asyncio
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.core.config import settings
from app.api.v1 import (
    auth,
    users,
    departments,
    incidents,
    resources,
    volunteers,
    tasks,
    notifications,
    audit,
    analytics,
    public,
    fund,
    uploads,
    admin,
    chat,
)
from app.db.base import Base
from app.db.session import engine
from app.services.alert_ingest import ingest_hazard_alerts
from app.services.fund import setup_fund_ledger_triggers, expire_abandoned_donations

logger = logging.getLogger(__name__)


def _sync_sqlite_alert_columns(sync_conn) -> None:
    """Ensure existing SQLite alerts tables have new moderation pipeline columns."""
    rows = sync_conn.execute(text("PRAGMA table_info(alerts)")).fetchall()
    existing_cols = {row[1] for row in rows}
    if not existing_cols:
        return
    alter_statements = [
        ("status", "ALTER TABLE alerts ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'published'"),
        ("source", "ALTER TABLE alerts ADD COLUMN source VARCHAR(20) NOT NULL DEFAULT 'manual'"),
        ("external_id", "ALTER TABLE alerts ADD COLUMN external_id VARCHAR(128)"),
        ("raw_data", "ALTER TABLE alerts ADD COLUMN raw_data TEXT"),
        ("reviewed_by", "ALTER TABLE alerts ADD COLUMN reviewed_by CHAR(32)"),
        ("reviewed_at", "ALTER TABLE alerts ADD COLUMN reviewed_at DATETIME"),
        ("reject_reason", "ALTER TABLE alerts ADD COLUMN reject_reason TEXT"),
    ]
    for col_name, sql in alter_statements:
        if col_name not in existing_cols:
            sync_conn.execute(text(sql))
    sync_conn.execute(text("CREATE INDEX IF NOT EXISTS ix_alerts_status ON alerts (status)"))
    sync_conn.execute(text("CREATE INDEX IF NOT EXISTS ix_alerts_source ON alerts (source)"))
    sync_conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_alerts_external_id ON alerts (external_id)"))


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.ENVIRONMENT != "testing":
        async with engine.begin() as conn:
            if "sqlite" in settings.DATABASE_URL:
                await conn.run_sync(Base.metadata.create_all)
                await conn.run_sync(_sync_sqlite_alert_columns)
            await setup_fund_ledger_triggers(conn)

    # Periodic background job to expire abandoned initiated checkouts (>30 min)
    async def cleanup_loop():
        from app.db.session import AsyncSessionLocal
        while True:
            try:
                await asyncio.sleep(300)
                async with AsyncSessionLocal() as session:
                    await expire_abandoned_donations(session)
            except asyncio.CancelledError:
                break
            except Exception:
                pass

    # Optional hazard alert ingestion scheduler (disabled unless ALERT_INGEST_ENABLED=true)
    async def _run_scheduled_ingest():
        from app.db.session import AsyncSessionLocal
        try:
            async with AsyncSessionLocal() as session:
                await ingest_hazard_alerts(db=session, cfg=settings, notify_admins=True)
                await session.commit()
        except Exception:
            logger.exception("Scheduled alert ingestion run failed")

    async def alert_ingest_loop():
        interval_seconds = max(60, settings.ALERT_INGEST_INTERVAL_MINUTES * 60)
        while True:
            try:
                await asyncio.sleep(interval_seconds)
                await _run_scheduled_ingest()
            except asyncio.CancelledError:
                break

    cleanup_task = asyncio.create_task(cleanup_loop())
    ingest_task = None
    scheduler = None
    if settings.ENVIRONMENT != "testing" and settings.ALERT_INGEST_ENABLED:
        interval_minutes = max(1, settings.ALERT_INGEST_INTERVAL_MINUTES)
        try:
            from apscheduler.schedulers.asyncio import AsyncIOScheduler
            scheduler = AsyncIOScheduler()
            scheduler.add_job(_run_scheduled_ingest, "interval", minutes=interval_minutes)
            scheduler.start()
        except ImportError:
            ingest_task = asyncio.create_task(alert_ingest_loop())

    yield
    cleanup_task.cancel()
    if scheduler is not None:
        scheduler.shutdown(wait=False)
    if ingest_task is not None:
        ingest_task.cancel()
    if settings.ENVIRONMENT != "testing":
        await engine.dispose()


app = FastAPI(
    title=settings.APP_NAME,
    description="Sahayog AI: AI Assisted Community Crisis Intelligence Platform for Nepal",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Health"])
async def root_health():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "environment": settings.ENVIRONMENT
    }


@app.get(f"{settings.API_V1_PREFIX}/health", tags=["Health"])
async def api_health():
    return {
        "status": "healthy",
        "version": "v1",
        "timestamp": "2026-11-18T15:47:00Z"
    }


# Include v1 Routers
app.include_router(auth.router, prefix=settings.API_V1_PREFIX)
app.include_router(users.router, prefix=settings.API_V1_PREFIX)
app.include_router(departments.router, prefix=settings.API_V1_PREFIX)
app.include_router(incidents.router, prefix=settings.API_V1_PREFIX)
app.include_router(resources.router, prefix=settings.API_V1_PREFIX)
app.include_router(volunteers.router, prefix=settings.API_V1_PREFIX)
app.include_router(tasks.router, prefix=settings.API_V1_PREFIX)
app.include_router(notifications.router, prefix=settings.API_V1_PREFIX)
app.include_router(audit.router, prefix=settings.API_V1_PREFIX)
app.include_router(analytics.router, prefix=settings.API_V1_PREFIX)
app.include_router(public.router, prefix=settings.API_V1_PREFIX)
app.include_router(fund.router, prefix=settings.API_V1_PREFIX)
app.include_router(uploads.router, prefix=settings.API_V1_PREFIX)
app.include_router(admin.router, prefix=settings.API_V1_PREFIX)
app.include_router(chat.router, prefix=settings.API_V1_PREFIX)

# Serve uploaded static media
from fastapi.staticfiles import StaticFiles
from pathlib import Path
UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


# Global Exception Handler for uniform JSON error responses
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    if settings.DEBUG:
        # In debug mode, allow default behavior or return formatted error
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": str(exc), "type": type(exc).__name__}
        )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred."}
    )
