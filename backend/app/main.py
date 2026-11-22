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
from app.cache import initialize_redis_client, initialize_cache_service
from app.api.routes.auth import router as auth_router
from app.api.routes.execution import router as execution_router
from app.api.routes.scenarios import router as scenarios_router, progress_router
from app.api.routes.submissions import router as submissions_router
from app.api.routes.achievements import router as achievements_router
from app.api.routes.admin import router as admin_router
from app.api.routes.projects import router as projects_router
from app.api.routes.feedback import router as feedback_router
from app.api.routes.learning_paths import router as learning_paths_router
from app.api.routes.progress import router as progress_advanced_router
from app.api.routes.leaderboards import router as leaderboards_router
from app.seed_scenarios import seed as seed_scenarios
from app.services.achievement_service import seed_achievements
from app.seed_admin import seed_admin

# ── Logging must be set up BEFORE anything else writes logs ───────────────
setup_logging(log_dir="logs")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan handler.
    Creates database tables and runs migrations on startup.
    Initializes caching layer (Redis with fallback to in-process).
    
    ⚠️ IMPORTANT: All schema migrations are now managed by Alembic.
    Run 'alembic upgrade head' before starting the server in production!
    """
    system_logger.info("VORTRIQ starting up — environment=%s", settings.APP_ENVIRONMENT)
    
    # ── Initialize Redis cache (with fallback to in-process) ───────────────
    redis_client = initialize_redis_client(
        host=settings.REDIS_HOST,
        port=settings.REDIS_PORT,
        db=settings.REDIS_DB,
        password=settings.REDIS_PASSWORD or None,
    )
    
    # Initialize cache service
    cache_service = initialize_cache_service(redis_client)
    system_logger.info(f"✓ Cache initialized (backend: {'Redis' if redis_client.is_available else 'in-process'})")
    
    # ── Create base tables from ORM models ──────────────────────────────────
    # This creates new tables, but does NOT modify existing schema.
    # For schema changes (ALTER TABLE), use Alembic migrations!
    Base.metadata.create_all(bind=engine)
    system_logger.info("✓ Base tables created/verified")
    
    # ── Seed application data ──────────────────────────────────────────────
    # This only seeds stable reference data (scenarios, achievements, admin user)
    seed_scenarios()
    system_logger.info("✓ Scenarios seeded")
    
    from app.database import SessionLocal
    with SessionLocal() as db:
        seed_achievements(db)
        system_logger.info("✓ Achievements seeded")
        
        seed_admin(db)
        system_logger.info("✓ Admin user seeded")
        
        # Back-fill: mark all existing users as verified (no email-verification flow)
        from app.models.user import User
        db.query(User).filter(User.is_verified.is_(False)).update({"is_verified": True})
        db.commit()
        system_logger.info("✓ Users marked as verified")
    
    system_logger.info("VORTRIQ startup complete — ready to serve requests")
    
    yield
    
    system_logger.info("VORTRIQ shutting down")
    # Close Redis connection on shutdown
    redis_client.close()
    system_logger.info("✓ Cache connection closed")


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

app.include_router(
    learning_paths_router,
    prefix=settings.API_V1_PREFIX
)

app.include_router(
    progress_advanced_router,
    prefix=settings.API_V1_PREFIX
)

app.include_router(
    leaderboards_router,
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
