from fastapi import APIRouter

from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.volunteers import router as volunteers_router
from app.api.v1.audit import router as audit_router
from app.api.v1.admin import router as admin_router
from app.api.v1.public import router as public_router

api_v1_router = APIRouter(prefix="/api/v1")

api_v1_router.include_router(auth_router, prefix="/auth", tags=["Authentication"])
api_v1_router.include_router(users_router, prefix="/users", tags=["Users"])
api_v1_router.include_router(volunteers_router, prefix="/volunteers", tags=["Volunteers"])
api_v1_router.include_router(audit_router, prefix="/audit-logs", tags=["Audit Logs"])
api_v1_router.include_router(admin_router, prefix="/admin", tags=["Admin Tools"])
api_v1_router.include_router(public_router, prefix="/public", tags=["Public Portal"])
