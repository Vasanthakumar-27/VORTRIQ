"""
VORTRIQ Configuration Module
Centralized settings management using Pydantic Settings
"""

from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import List


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""

    # App Info
    APP_NAME: str = "VORTRIQ"
    APP_ENVIRONMENT: str = "development"   # development | production
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"

    # Database (SQLite for development, PostgreSQL for production)
    DATABASE_URL: str = "sqlite:///./vortriq.db"

    # JWT Authentication
    SECRET_KEY: str = "change-me-in-production-use-openssl-rand-hex-32"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # CORS — production adds FRONTEND_URL automatically
    FRONTEND_URL: str = "http://localhost:3000"
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:3002",
        "http://localhost:3003",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        "http://127.0.0.1:3002",
        "http://127.0.0.1:3003",
    ]

    # Code Execution
    EXECUTION_TIMEOUT: int = 5        # seconds; used by CodeExecutor
    MAX_OUTPUT_SIZE: int = 10_000     # characters
    MEMORY_LIMIT_MB: int = 128        # Docker memory limit

    # Rate Limiting (requests per minute)
    RATE_LIMIT_DEFAULT: str = "60/minute"
    RATE_LIMIT_EXECUTION: str = "10/minute"
    RATE_LIMIT_AUTH: str = "20/minute"

    # Email / SMTP (optional — password reset emails are sent only when SMTP_HOST is set)
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = ""
    SMTP_USE_TLS: bool = True

    # Redis Cache (optional — falls back to in-process cache if unavailable)
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0
    REDIS_PASSWORD: str = ""
    REDIS_SOCKET_TIMEOUT: float = 2.0  # seconds

    # Owner / Admin account (seeded automatically on first startup)
    ADMIN_EMAIL: str = "vortriq@ac.dev"
    ADMIN_USERNAME: str = "vortriq_@#"
    ADMIN_PASSWORD: str = "Vortriq@#123"

    class Config:
        env_file = ".env"
        case_sensitive = True


@lru_cache
def get_settings() -> Settings:
    """Cache and return settings instance"""
    return Settings()


settings = get_settings()
