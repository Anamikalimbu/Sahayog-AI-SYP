import logging
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded

from app.api.v1 import api_v1_router
from app.core.config import settings
from app.core.deps import AuthError
from app.services.email.dev import get_dev_outbox, clear_dev_outbox
from app.services.rate_limit import limiter

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("sahayog")

app = FastAPI(
    title="Sahayog AI REST API",
    description="Crisis Response Coordination & Community Intelligence Platform for Nepal",
    version="1.0.0",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
)

# Attach rate limiter to state
app.state.limiter = limiter

# CORS Middleware
origins = settings.CORS_ORIGINS
if isinstance(origins, str):
    origins = [origins]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["Set-Cookie"],
)


# Exception Handlers
@app.exception_handler(AuthError)
async def auth_error_handler(request: Request, exc: AuthError):
    return JSONResponse(
        status_code=exc.status_code,
        content=exc.detail,
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    if isinstance(exc.detail, dict) and "error" in exc.detail:
        content = exc.detail
    elif isinstance(exc.detail, str):
        code_map = {
            400: "bad_request",
            401: "unauthorized",
            403: "forbidden",
            404: "not_found",
            409: "conflict",
            429: "rate_limit_exceeded",
        }
        content = {
            "error": {
                "code": code_map.get(exc.status_code, "http_error"),
                "message": exc.detail,
            }
        }
    else:
        content = {"error": exc.detail}
    return JSONResponse(
        status_code=exc.status_code,
        content=content,
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    field_errors = {}
    for error in exc.errors():
        field_name = ".".join(str(loc) for loc in error.get("loc", []) if loc != "body")
        field_errors[field_name] = error.get("msg")

    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "error": {
                "code": "validation_error",
                "message": "Input validation failed. Please check the submitted fields.",
                "fields": field_errors,
            }
        },
    )


@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={
            "error": {
                "code": "rate_limit_exceeded",
                "message": "Too many requests. Please wait a moment before trying again.",
            }
        },
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    logger.exception(f"Unhandled server error: {exc}")
    message = str(exc) if settings.DEBUG else "An unexpected internal server error occurred."
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": {
                "code": "internal_server_error",
                "message": message,
            }
        },
    )


# Root Health & Diagnostics
@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "service": "sahayog-api",
        "version": "1.0.0",
        "environment": settings.ENVIRONMENT,
    }


# Dev-only transactional outbox viewer
if settings.ENVIRONMENT.lower() == "development" or settings.DEBUG:
    @app.get("/dev/outbox", tags=["Development"])
    async def dev_outbox():
        """Retrieve simulated emails sent by the application in development mode."""
        return {
            "total": len(get_dev_outbox()),
            "messages": get_dev_outbox(),
        }

    @app.post("/dev/outbox/clear", tags=["Development"])
    async def dev_outbox_clear():
        clear_dev_outbox()
        return {"message": "Development outbox cleared."}


# Mount API V1
app.include_router(api_v1_router)
