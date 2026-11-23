import asyncio
import os
import sys

# Ensure backend root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + "/.."))

TEST_DB_PATH = "test_sahayog_direct.db"
TEST_DB_URL = f"sqlite+aiosqlite:///{TEST_DB_PATH}"

os.environ["DATABASE_URL"] = TEST_DB_URL
os.environ["ENVIRONMENT"] = "testing"
os.environ["DEBUG"] = "true"

from app.core.config import settings
settings.DATABASE_URL = TEST_DB_URL
settings.ENVIRONMENT = "testing"

from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from app.main import app
from app.db.base import Base
from app.db.session import get_db
from app.models.user import User, RoleEnum, ApprovalStatusEnum
from app.models.department import Department
from app.core.security import get_password_hash

async def run_direct():
    if os.path.exists(TEST_DB_PATH):
        try:
            os.remove(TEST_DB_PATH)
        except OSError:
            pass

    print("1. Creating engine...")
    engine = create_async_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
    session_factory = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)

    print("2. Creating tables...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    print("3. Seeding users...")
    async with session_factory() as session:
        dept = Department(name="Koshi HQ", district="Sunsari", description="Test HQ")
        session.add(dept)
        await session.flush()
        admin = User(
            email="admin@sahayog.test",
            full_name="Admin User",
            password_hash=get_password_hash("Admin123!"),
            role=RoleEnum.ADMIN,
            is_active=True,
            approval_status=ApprovalStatusEnum.APPROVED,
        )
        citizen = User(
            email="citizen@sahayog.test",
            full_name="Citizen User",
            password_hash=get_password_hash("Citizen123!"),
            role=RoleEnum.CITIZEN,
            is_active=True,
            approval_status=ApprovalStatusEnum.APPROVED,
        )
        session.add_all([admin, citizen])
        await session.commit()

    async def override_get_db():
        async with session_factory() as s:
            yield s

    app.dependency_overrides[get_db] = override_get_db

    print("4. Testing endpoints...")
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        # Health check
        res = await client.get("/health")
        print("Health status:", res.status_code, res.json())
        assert res.status_code == 200

        # Login
        login_res = await client.post("/api/v1/auth/login", json={
            "email": "admin@sahayog.test",
            "password": "Admin123!"
        })
        print("Login status:", login_res.status_code, login_res.json())
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        print("Obtained token:", token[:20], "...")

        # Auth/Me
        me_res = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
        print("Me status:", me_res.status_code, me_res.json()["email"])
        assert me_res.status_code == 200

        # Register new citizen
        reg_res = await client.post("/api/v1/auth/register", json={
            "email": "newuser@test.com",
            "full_name": "New Person",
            "password": "SecurePassword123!",
            "role": "citizen"
        })
        print("Register status:", reg_res.status_code, reg_res.json()["user"]["email"])
        assert reg_res.status_code == 201

        # Departments (Admin access)
        dept_res = await client.get("/api/v1/departments", headers={"Authorization": f"Bearer {token}"})
        print("Departments list status:", dept_res.status_code, len(dept_res.json()), "departments")
        assert dept_res.status_code == 200

    await engine.dispose()
    if os.path.exists(TEST_DB_PATH):
        try:
            os.remove(TEST_DB_PATH)
        except OSError:
            pass
    print("ALL TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(run_direct())
