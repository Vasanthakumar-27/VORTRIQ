"""
VORTRIQ - FastAPI Main Application
Real-world capability training platform for software engineers
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.config import settings
from app.database import engine, Base
from app.api.routes.auth import router as auth_router
from app.api.routes.execution import router as execution_router
from app.api.routes.scenarios import router as scenarios_router, progress_router
from app.seed_scenarios import seed as seed_scenarios


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan handler.
    Creates database tables on startup.
    """
    # Create tables on startup
    Base.metadata.create_all(bind=engine)
    seed_scenarios()
    yield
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
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS - allow all localhost ports used by Next.js dev server
CORS_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
    "http://localhost:3003",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
    "http://127.0.0.1:3002",
    "http://127.0.0.1:3003",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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


@app.get("/", tags=["Root"])
async def root():
    """Root endpoint - API health check"""
    return {
        "name": settings.APP_NAME,
        "version": "1.0.0",
        "status": "operational",
        "message": "Welcome to VORTRIQ API"
    }


@app.get("/health", tags=["Health"])
async def health_check():
    """Health check endpoint for monitoring"""
    return {
        "status": "healthy",
        "database": "connected"
    }
