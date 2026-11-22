import json
from typing import List, Union
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # Security Keys
    SECRET_KEY: str = "dev-secret-key-for-sahayog-ai-crisis-platform-secure-change-in-prod-min32bytes!"
    JWT_SECRET: str = "dev-jwt-secret-key-for-sahayog-ai-crisis-platform-secure-change-in-prod-min32bytes!"
    COOKIE_SECRET: str = "dev-cookie-secret-for-sahayog-ai-crisis-platform-secure-change-in-prod-min32!"
    ALGORITHM: str = "HS256"

    # Token Lifespans
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    REFRESH_TOKEN_REMEMBER_DAYS: int = 30
    PASSWORD_RESET_EXPIRE_MINUTES: int = 30
    INVITATION_EXPIRE_HOURS: int = 72

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./backend/sahayog_local.db"
    DATABASE_URL_SYNC: str = "sqlite:///./backend/sahayog_local.db"

    # Seed Admin
    BOOTSTRAP_ADMIN_EMAIL: str = "admin@sahayog.test"
    BOOTSTRAP_ADMIN_PASSWORD: str = "SahayogAdmin2026!"

    # System Flags
    REQUIRE_EMAIL_VERIFICATION: bool = False

    # CORS & URLs
    CORS_ORIGINS: Union[List[str], str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    FRONTEND_URL: str = "http://localhost:3000"

    # Email
    EMAIL_BACKEND: str = "console"  # "console" or "smtp"
    SMTP_HOST: str = "localhost"
    SMTP_PORT: int = 1025
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = "noreply@sahayog.ai"

    # Rate Limiting
    RATE_LIMIT_LOGIN: str = "10/minute"
    RATE_LIMIT_REGISTER: str = "5/minute"
    RATE_LIMIT_FORGOT_PASSWORD: str = "5/minute"
    RATE_LIMIT_PUBLIC: str = "60/minute"

    # Social links
    SOCIAL_FACEBOOK_URL: str = ""
    SOCIAL_TWITTER_URL: str = ""
    SOCIAL_GITHUB_URL: str = ""

    @field_validator("CORS_ORIGINS", mode="before")
    def parse_cors_origins(cls, v):
        if isinstance(v, str):
            try:
                return json.loads(v)
            except Exception:
                return [origin.strip() for origin in v.split(",") if origin.strip()]
        return v

    def validate_production_secrets(self) -> None:
        """Refuse to run in production with insecure default secrets."""
        if self.ENVIRONMENT.lower() == "production":
            insecure_defaults = [
                "dev-secret-key",
                "dev-jwt-secret-key",
                "dev-cookie-secret",
                "SahayogAdmin2026!",
            ]
            for val in [self.SECRET_KEY, self.JWT_SECRET, self.COOKIE_SECRET, self.BOOTSTRAP_ADMIN_PASSWORD]:
                if any(default in val for default in insecure_defaults):
                    raise ValueError(
                        "CRITICAL SECURITY ERROR: Application cannot start in production "
                        "with default secret keys or demo passwords! Update .env with secure random secrets."
                    )


settings = Settings()
settings.validate_production_secrets()
