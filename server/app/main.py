import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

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
from app.services.fund import setup_fund_ledger_triggers, expire_abandoned_donations


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.ENVIRONMENT != "testing":
        async with engine.begin() as conn:
            if "sqlite" in settings.DATABASE_URL:
                await conn.run_sync(Base.metadata.create_all)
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

    cleanup_task = asyncio.create_task(cleanup_loop())
    yield
    cleanup_task.cancel()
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
