"""
VORTRIQ - FastAPI Main Application
Real-world capability training platform for software engineers
"""

import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from contextlib import asynccontextmanager
from sqlalchemy import text
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from app.config import settings
from app.database import engine, Base
from app.logging_config import setup_logging, system_logger
from app.middleware.rate_limiter import limiter
from app.middleware.error_handlers import (
    http_exception_handler,
    validation_exception_handler,
    rate_limit_handler,
    generic_exception_handler,
)
from app.api.routes.auth import router as auth_router
from app.api.routes.execution import router as execution_router
from app.api.routes.scenarios import router as scenarios_router, progress_router
from app.api.routes.submissions import router as submissions_router
from app.api.routes.achievements import router as achievements_router
from app.api.routes.admin import router as admin_router
from app.api.routes.projects import router as projects_router
from app.api.routes.feedback import router as feedback_router
from app.seed_scenarios import seed as seed_scenarios
from app.services.achievement_service import seed_achievements
from app.seed_admin import seed_admin

# ── Logging must be set up BEFORE anything else writes logs ───────────────
setup_logging(log_dir="logs")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan handler.
    Creates database tables on startup.
    """
    system_logger.info("VORTRIQ starting up — environment=%s", settings.APP_ENVIRONMENT)
    # Create tables on startup
    Base.metadata.create_all(bind=engine)
    # Soft migration: add hints_used column to existing DBs that predate the column
    with engine.connect() as conn:
        try:
            conn.execute(text("ALTER TABLE user_progress ADD COLUMN hints_used INTEGER DEFAULT 0"))
            conn.commit()
        except Exception:
            pass  # Column already exists — safe to ignore
        # Soft migration: social profile columns on users table
        for col_def in [
            "github VARCHAR(100)",
            "linkedin VARCHAR(200)",
            "gmail_contact VARCHAR(255)",
            "full_name VARCHAR(100)",
            "phone VARCHAR(20)",
            "location VARCHAR(100)",
            "occupation VARCHAR(100)",
            "company VARCHAR(100)",
            "bio VARCHAR(500)",
            "website VARCHAR(200)",
            "avatar_url VARCHAR(500)",
        ]:
            try:
                conn.execute(text(f"ALTER TABLE users ADD COLUMN {col_def}"))
                conn.commit()
            except Exception:
                pass  # Column already exists
        # Soft migration: scenario_type and time_limit on scenarios table
        for col_def in [
            "scenario_type VARCHAR(50)",
            "time_limit INTEGER",
        ]:
            try:
                conn.execute(text(f"ALTER TABLE scenarios ADD COLUMN {col_def}"))
                conn.commit()
            except Exception:
                pass  # Column already exists
        # Soft migration: time_taken on user_progress table
        try:
            conn.execute(text("ALTER TABLE user_progress ADD COLUMN time_taken FLOAT"))
            conn.commit()
        except Exception:
            pass  # Column already exists
        # Soft migration: score on user_progress table
        try:
            conn.execute(text("ALTER TABLE user_progress ADD COLUMN score FLOAT"))
            conn.commit()
        except Exception:
            pass  # Column already exists
        # Soft migration: gamification columns on users table
        for col_def in [
            "current_streak INTEGER DEFAULT 0",
            "longest_streak INTEGER DEFAULT 0",
            "last_active_date DATETIME",
            "total_xp INTEGER DEFAULT 0",
            "is_admin BOOLEAN DEFAULT 0",
            "reset_token VARCHAR(64)",
            "reset_token_expires DATETIME",
        ]:
            try:
                conn.execute(text(f"ALTER TABLE users ADD COLUMN {col_def}"))
                conn.commit()
            except Exception:
                pass  # Column already exists
        # Soft migration: test_cases on scenarios table
        try:
            conn.execute(text("ALTER TABLE scenarios ADD COLUMN test_cases TEXT"))
            conn.commit()
        except Exception:
            pass
        # Soft migration: language support columns on scenarios table
        for col_def in [
            "language VARCHAR(20) DEFAULT 'python'",
            "languages_enabled TEXT",
        ]:
            try:
                conn.execute(text(f"ALTER TABLE scenarios ADD COLUMN {col_def}"))
                conn.commit()
            except Exception:
                pass  # Column already exists
        # Soft migration: project_challenges table columns (created by SQLAlchemy, but add optionally)
        # New tables are created by Base.metadata.create_all above, so no ALTER needed.
        # feedback table: same — created fresh. No ALTER needed for brand-new tables.
    seed_scenarios()
    # Seed achievement catalogue + owner admin account
    from app.database import SessionLocal
    with SessionLocal() as db:
        seed_achievements(db)
        seed_admin(db)
    system_logger.info("VORTRIQ startup complete")
    yield
    system_logger.info("VORTRIQ shutting down")
    # Cleanup on shutdown (if needed)


# Create FastAPI application
app = FastAPI(
    title=settings.APP_NAME,
    description="""
    ## VORTRIQ API

    Real-world capability training platform for software engineers.

    ### Features:
    - User Authentication (JWT-based)
    - Learning Mode (guided exercises)
    - Practice Mode (debugging scenarios)
    - Challenge Mode (timed simulations)
    - Performance Tracking

    ### Version 1 Focus:
    - Python backend debugging simulations
    """,
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs" if settings.APP_ENVIRONMENT != "production" else None,
    redoc_url="/redoc" if settings.APP_ENVIRONMENT != "production" else None,
)

# ── Rate limiter state ────────────────────────────────────────────────────
app.state.limiter = limiter
app.add_middleware(SlowAPIMiddleware)

# ── CORS — always allow localhost dev origins + configured FRONTEND_URL ───
CORS_ORIGINS = list({
    settings.FRONTEND_URL,        # prod frontend URL from env
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
    "http://localhost:3003",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
    "http://127.0.0.1:3002",
    "http://127.0.0.1:3003",
})

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Exception handlers ────────────────────────────────────────────────────
app.add_exception_handler(StarletteHTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(RateLimitExceeded, rate_limit_handler)
app.add_exception_handler(Exception, generic_exception_handler)

# Include routers
app.include_router(
    auth_router,
    prefix=settings.API_V1_PREFIX
)

app.include_router(
    execution_router,
    prefix=settings.API_V1_PREFIX
)

app.include_router(
    scenarios_router,
    prefix=settings.API_V1_PREFIX
)

app.include_router(
    progress_router,
    prefix=settings.API_V1_PREFIX
)

app.include_router(
    submissions_router,
    prefix=settings.API_V1_PREFIX
)

app.include_router(
    achievements_router,
    prefix=settings.API_V1_PREFIX
)

app.include_router(
    admin_router,
    prefix=settings.API_V1_PREFIX
)

app.include_router(
    projects_router,
    prefix=settings.API_V1_PREFIX
)

app.include_router(
    feedback_router,
    prefix=settings.API_V1_PREFIX
)

# ── Static file serving for avatars ──────────────────────────────────────
_UPLOADS_DIR = os.path.join(os.path.dirname(__file__), "..", "uploads")
os.makedirs(os.path.join(_UPLOADS_DIR, "avatars"), exist_ok=True)
app.mount("/uploads", StaticFiles(directory=_UPLOADS_DIR), name="uploads")


@app.get("/", tags=["Root"])
async def root():
    """Root endpoint"""
    return {
        "name": settings.APP_NAME,
        "version": "1.0.0",
        "status": "operational",
        "message": "Welcome to VORTRIQ API",
    }


@app.get("/health", tags=["Health"])
async def health_check():
    """
    Health check endpoint for uptime monitoring (Render, Railway, UptimeRobot…).
    Verifies the database is reachable before returning 200.
    """
    db_status = "connected"
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as exc:
        system_logger.error("Health check DB ping failed: %s", exc)
        db_status = "unavailable"

    return {
        "status": "ok",
        "service": "vortriq-backend",
        "environment": settings.APP_ENVIRONMENT,
        "database": db_status,
    }
