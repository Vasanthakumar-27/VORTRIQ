# VORTRIQ Deployment Guide

Complete setup and deployment instructions for the VORTRIQ learning platform.

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Prerequisites](#prerequisites)
3. [Environment Setup](#environment-setup)
4. [Local Development](#local-development)
5. [Database Setup](#database-setup)
6. [Running Tests](#running-tests)
7. [Production Deployment](#production-deployment)
8. [API Documentation](#api-documentation)
9. [Troubleshooting](#troubleshooting)

---

## Quick Start

```bash
# 1. Clone repository and navigate to project
cd v:\Documents\VS CODE\VORTRIQ

# 2. Create virtual environment
python -m venv .venv
.venv\Scripts\Activate.ps1

# 3. Install dependencies
cd backend
pip install -r requirements.txt

# 4. Start backend server
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# 5. Start frontend (in another terminal)
cd frontend
npm install
npm run dev
```

Server will be available at: `http://127.0.0.1:8000`

---

## Prerequisites

### Required Software:
- **Python 3.10+** - [Download](https://www.python.org/downloads/)
- **Node.js 18+** - [Download](https://nodejs.org/)
- **Git** - [Download](https://git-scm.com/)
- **SQLite3** - Included with Python

### Optional (for production):
- **PostgreSQL** - Production database
- **Redis** - Caching layer
- **Docker** - Containerization

---

## Environment Setup

### 1. Create Virtual Environment

```bash
# Windows PowerShell
python -m venv .venv
.venv\Scripts\Activate.ps1

# Windows Command Prompt
python -m venv .venv
.venv\Scripts\activate.bat

# Linux/Mac
python3 -m venv .venv
source .venv/bin/activate
```

### 2. Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create `backend/.env` file:

```env
# Application
APP_NAME=VORTRIQ
APP_ENVIRONMENT=development
DEBUG=True

# Database (SQLite for development)
DATABASE_URL=sqlite:///./vortriq.db

# Optional: PostgreSQL for production
# DATABASE_URL=postgresql://user:password@localhost/vortriq

# JWT & Security
SECRET_KEY=your-secret-key-here-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Admin User
ADMIN_USERNAME=admin
ADMIN_EMAIL=admin@vortriq.local
ADMIN_PASSWORD=Admin@123

# Frontend
FRONTEND_URL=http://localhost:3000

# Redis (optional)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0
REDIS_PASSWORD=

# Email (optional)
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password

# Turing Test Limits
MAX_TURING_TESTS_PER_DAY=10
```

### 4. Install Frontend Dependencies

```bash
cd frontend
npm install
```

---

## Local Development

### Start Backend Server

```bash
cd backend
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**Output:**
```
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Application startup complete
```

### Start Frontend Server

```bash
cd frontend
npm run dev
```

**Output:**
```
Local:        http://127.0.0.1:3000
```

### Access Applications

- **Backend API**: `http://127.0.0.1:8000`
  - Swagger UI: `http://127.0.0.1:8000/docs`
  - ReDoc: `http://127.0.0.1:8000/redoc`
  
- **Frontend**: `http://127.0.0.1:3000`

---

## Database Setup

### Automatic Setup (Development)

The database is automatically created on first run using SQLAlchemy ORM. No manual setup needed.

### Database Migrations

```bash
cd backend

# Create new migration
alembic revision --autogenerate -m "Description of changes"

# Apply migrations
alembic upgrade head

# Downgrade migrations
alembic downgrade -1
```

### Seed Initial Data

Data is automatically seeded on application startup:
- **Scenarios**: 277 total (50 learning, 34 practice, 193 challenge)
- **Learning Paths**: 5 predefined paths with 82 scenario associations
- **Achievements**: 12 standard achievements
- **Admin User**: credentials in `.env`

### Inspect Database

```bash
# SQLite (development)
sqlite3 vortriq.db
.tables
.schema scenarios
SELECT COUNT(*) FROM scenarios;

# PostgreSQL (production)
psql -U user -d vortriq
\dt
\d scenarios
SELECT COUNT(*) FROM scenarios;
```

---

## Running Tests

### Backend Test Suite

```bash
cd backend

# Run comprehensive backend tests (21 tests)
python comprehensive_backend_tests.py

# Run leaderboard tests (31 tests)
python leaderboard_tests.py

# Run pytest with coverage
pytest --cov=app tests/
```

### Expected Results

```
COMPREHENSIVE BACKEND TESTS:
  ✓ Learning Path Service (4 tests)
  ✓ Progress Tracking Service (7 tests)
  ✓ Data Integrity (4 tests)
  ✓ Error Handling (3 tests)
  ✓ Query Performance (3 tests)
  
Result: 21/21 PASSED

LEADERBOARD TESTS:
  ✓ Global Leaderboard (5 tests)
  ✓ Difficulty Leaderboards (4 tests)
  ✓ Time-based Leaderboards (4 tests)
  ✓ Speed/Streak/Achievement (9 tests)
  ✓ User Rank & Summary (4 tests)
  ✓ Pagination & Performance (3 tests)
  
Result: 31/31 PASSED
```

---

## Production Deployment

### 1. Prepare for Production

Update `backend/.env`:

```env
APP_ENVIRONMENT=production
DEBUG=False

# Use PostgreSQL instead of SQLite
DATABASE_URL=postgresql://user:password@db.host/vortriq

# Change secret key!
SECRET_KEY=change-me-to-random-string-minimum-32-chars

# Update admin password
ADMIN_PASSWORD=secure-password-here

# Use real frontend URL
FRONTEND_URL=https://yourdomain.com

# Use real Redis instance
REDIS_HOST=cache.yourdomain.com
REDIS_PASSWORD=redis-password
```

### 2. Install Production Dependencies

```bash
# Gunicorn (WSGI server)
pip install gunicorn
pip install psycopg2-binary  # PostgreSQL support

# Build frontend
cd frontend
npm run build
```

### 3. Deploy Backend

#### Option A: Gunicorn + Nginx

```bash
# Start with Gunicorn
cd backend
gunicorn -w 4 -b 0.0.0.0:8000 app.main:app

# Or with systemd service (Linux):
# Create /etc/systemd/system/vortriq.service
```

**Nginx Config:**
```nginx
upstream vortriq {
    server 127.0.0.1:8000;
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;
    
    ssl_certificate /etc/ssl/certs/certificate.crt;
    ssl_certificate_key /etc/ssl/private/key.key;
    
    location / {
        proxy_pass http://vortriq;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

#### Option B: Docker

Create `backend/Dockerfile`:

```dockerfile
FROM python:3.10-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```bash
# Build image
docker build -t vortriq-backend:latest .

# Run container
docker run -p 8000:8000 \
  -e DATABASE_URL=postgresql://... \
  -e SECRET_KEY=... \
  vortriq-backend:latest
```

#### Option C: Render.com / Railway / Heroku

1. Push code to GitHub
2. Connect repository to deployment platform
3. Set environment variables
4. Deploy automatically

**Environment Variables to Set:**
```
APP_ENVIRONMENT=production
DATABASE_URL=<platform-provided-postgresql>
SECRET_KEY=<generate-secure-key>
ADMIN_PASSWORD=<secure-password>
FRONTEND_URL=https://yourdomain.com
```

### 4. Deploy Frontend

#### Vercel (Recommended for Next.js)

```bash
npm install -g vercel
vercel --prod
```

Set environment variables in Vercel dashboard:
```
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

#### Manual Deployment

```bash
# Build
npm run build

# Deploy 'out' directory to static host
# Or use your hosting provider's CLI
```

---

## API Documentation

### Key Endpoints

All endpoints require authentication via JWT token in `Authorization: Bearer <token>` header.

### Authentication

```
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh
```

### Scenarios

```
GET /api/v1/scenarios?mode=learning&difficulty=beginner
GET /api/v1/scenarios/{scenario_id}
POST /api/v1/scenarios/{scenario_id}/submit
```

### Learning Paths

```
GET /api/v1/learning-paths
GET /api/v1/learning-paths/{path_id}
POST /api/v1/learning-paths/{path_id}/enroll
GET /api/v1/learning-paths/user/enrolled
```

### Progress Tracking

```
GET /api/v1/progress/overview
GET /api/v1/progress/by-difficulty
GET /api/v1/progress/by-mode
GET /api/v1/progress/dashboard
GET /api/v1/progress/export-csv
```

### Recommendations

```
GET /api/v1/recommendations/skills
GET /api/v1/recommendations/paths
GET /api/v1/recommendations/gaps
GET /api/v1/recommendations/challenges
GET /api/v1/recommendations/personalized
```

### Leaderboards

```
GET /api/v1/leaderboards/global
GET /api/v1/leaderboards/difficulty/{difficulty}
GET /api/v1/leaderboards/weekly
GET /api/v1/leaderboards/monthly
GET /api/v1/leaderboards/speed
GET /api/v1/leaderboards/streaks
GET /api/v1/leaderboards/achievements
GET /api/v1/leaderboards/rank/{user_id}
GET /api/v1/leaderboards/summary/{user_id}
```

### Full API Documentation

Interactive API docs available at:
- **Swagger UI**: `http://your-server:8000/docs`
- **ReDoc**: `http://your-server:8000/redoc`

---

## Troubleshooting

### Backend Won't Start

**Error: `ModuleNotFoundError: No module named 'slowapi'`**
```bash
pip install slowapi
```

**Error: Database locked**
```bash
# SQLite database is locked by another process
# Kill all Python processes or restart your terminal
```

**Error: Port 8000 already in use**
```bash
# Use different port
python -m uvicorn app.main:app --port 8001
```

### Database Issues

**Error: No such table**
```bash
# Tables not created - initial startup should handle this
# If manual setup needed:
cd backend
python -c "from app.database import Base, engine; Base.metadata.create_all(bind=engine)"
```

**Error: CORS blocked**
```
# CORS is configured for localhost dev URLs
# Update CORS_ORIGINS in app/main.py for your domain
```

### Performance Issues

**Slow queries:**
```bash
# Check database with proper indexes
sqlite3 vortriq.db "PRAGMA index_list(user_progress);"

# Add indexes if missing
sqlite3 vortriq.db "CREATE INDEX idx_user_progress_user_id ON user_progress(user_id);"
```

**High memory usage:**
```bash
# Use production server with memory limits
gunicorn -w 1 --max-requests 1000 app.main:app
```

### Redis Connection Failed

This is normal in development - the app falls back to in-process caching. For production:

```bash
# Install Redis
# Windows: https://github.com/tporadowski/redis/releases
# Linux: sudo apt-get install redis-server
# macOS: brew install redis

# Start Redis
redis-server
# Or with systemd: sudo systemctl start redis-server

# Verify connection
redis-cli ping
# Should output: PONG
```

---

## Monitoring & Logs

### Backend Logs

```bash
# Real-time logs
tail -f logs/app.log
tail -f logs/errors.log

# Full log paths
# logs/app.log - Application logs
# logs/errors.log - Error logs
```

### Health Check

```bash
curl http://127.0.0.1:8000/health
# Response: {"status":"ok","service":"vortriq-backend",...}
```

### Application Metrics

- **API Requests**: All requests logged with timestamps
- **Database Queries**: Query times tracked
- **Cache Performance**: Hit/miss ratios available
- **User Activity**: Tracked in user_progress table

---

## Security Checklist

- [ ] Change `SECRET_KEY` in production
- [ ] Change `ADMIN_PASSWORD` in production
- [ ] Enable HTTPS/SSL certificates
- [ ] Set strong database passwords
- [ ] Configure firewall rules
- [ ] Enable rate limiting (slowapi configured)
- [ ] Use PostgreSQL instead of SQLite
- [ ] Set up automated backups
- [ ] Monitor logs for errors
- [ ] Keep dependencies updated

---

## File Structure

```
VORTRIQ/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/         # API endpoints
│   │   ├── models/              # Database models
│   │   ├── schemas/             # Pydantic schemas
│   │   ├── services/            # Business logic
│   │   ├── middleware/          # Request middleware
│   │   ├── main.py              # App initialization
│   │   ├── database.py          # DB configuration
│   │   └── config.py            # Settings
│   ├── alembic/                 # Database migrations
│   ├── logs/                    # Application logs
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── app/                 # Next.js app directory
│   │   ├── components/          # React components
│   │   ├── lib/                 # Utilities
│   │   └── types/               # TypeScript types
│   ├── package.json
│   └── tsconfig.json
│
├── content/                     # JSON scenario data
├── DEPLOYMENT.md
└── README.md
```

---

## Support & Resources

- **Documentation**: See `DEPLOYMENT.md`, `README.md`, `ADVANCED_FEATURES_REPORT.md`
- **Test Results**: Run `python comprehensive_backend_tests.py`
- **API Docs**: Visit `http://server:8000/docs`
- **Logs**: Check `backend/logs/` directory

---

**Deployment Guide v1.0** | Last Updated: April 8, 2026
