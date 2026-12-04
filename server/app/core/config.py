from typing import List, Optional, Union
from pydantic import AnyHttpUrl, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    APP_NAME: str = "Sahayog AI"
    API_V1_PREFIX: str = "/api/v1"

    # Database: SQLite fallback for local development / testing without Docker;
    # Docker Compose overrides this with PostgreSQL + PostGIS: postgresql+asyncpg://...
    DATABASE_URL: str = "sqlite+aiosqlite:///./sahayog.db"
    POSTGRES_USER: str = "sahayog_user"
    POSTGRES_PASSWORD: str = "sahayog_secure_password"
    POSTGRES_DB: str = "sahayog_db"
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432

    # JWT Authentication
    JWT_SECRET: str = "super_secret_jwt_key_sahayog_ai_development_2026_demo_only"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # CORS
    CORS_ORIGINS: Union[List[str], str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v):
        if isinstance(v, str):
            return [i.strip() for i in v.split(",") if i.strip()]
        return v

    # AI / LLM Configuration
    AI_MODE: str = "demo"  # 'demo', 'gemini', 'openai', or 'anthropic'
    LLM_PROVIDER: str = "gemini"
    LLM_API_KEY: Optional[str] = None
    GEMINI_API_KEY: Optional[str] = None
    LLM_MODEL: str = "gemini-1.5-flash"
    AI_CONFIDENCE_THRESHOLD: float = 0.60

    # Demo Mode & Guided Sandbox
    DEMO_MODE: bool = False

    # Web Push (VAPID)
    VAPID_PUBLIC_KEY: str = "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U"
    VAPID_PRIVATE_KEY: str = "AVz0F-6t8q-Gf7bZ-x_6U3dJ2uY8z-XyV9u1bC4a_8E"
    VAPID_CLAIMS_EMAIL: str = "admin@sahayog.test"

    # Relief Fund & Payment Gateway Configuration
    PAYMENT_MODE: str = "mock"  # 'mock', 'sandbox', or 'live'
    DONATION_MIN_PAISA: int = 1000  # NPR 10 = 1,000 paisa
    DONATION_MAX_PAISA: int = 50000000  # NPR 500,000 = 50,000,000 paisa
    DEFAULT_CURRENCY: str = "NPR"
    FRONTEND_BASE_URL: str = "http://localhost:3000"

    # eSewa Sandbox Credentials (official test keys from developer.esewa.com.np)
    ESEWA_MERCHANT_CODE: str = "EPAYTEST"
    ESEWA_SECRET_KEY: str = "8gBm/:&EnhH.1/q"
    ESEWA_FORM_URL: str = "https://rc-epay.esewa.com.np/api/epay/main/v2/form"
    ESEWA_VERIFY_URL: str = "https://rc.esewa.com.np/api/epay/transaction/status/"

    # Khalti Sandbox Credentials (official test keys from docs.khalti.com)
    KHALTI_PUBLIC_KEY: str = "test_public_key_dc74e0fd57cb46cd93832aee0a505e0a"
    KHALTI_SECRET_KEY: str = "test_secret_key_f59e8b7d18b2499fbe138f68b8254448"
    KHALTI_BASE_URL: str = "https://a.khalti.com/api/v2"

    @field_validator("PAYMENT_MODE")
    @classmethod
    def validate_payment_mode(cls, v, info):
        # Prevent starting in live mode with missing or test keys
        if v == "live":
            raise ValueError(
                "Cannot start in 'live' payment mode without verified commercial merchant credentials. Use 'mock' or 'sandbox'."
            )
        return v

    # Automatic hazard alert ingestion (disabled by default; drafts require admin approval)
    ALERT_INGEST_ENABLED: bool = False
    ALERT_INGEST_INTERVAL_MINUTES: int = 15
    ALERT_INGEST_TIMEOUT_SECONDS: float = 10.0
    ALERT_FLOOD_WARNING_DEFAULT_M: float = 5.0
    ALERT_FLOOD_DANGER_DEFAULT_M: float = 6.5
    ALERT_WARNING_RATIO: float = 1.0
    ALERT_DANGER_RATIO: float = 1.0

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()
