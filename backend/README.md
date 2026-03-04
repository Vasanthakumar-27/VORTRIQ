# VORTRIQ Backend

## Setup Instructions

### 1. Create Virtual Environment
```bash
python -m venv venv
venv\Scripts\activate  # Windows
# or
source venv/bin/activate  # Linux/Mac
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Configure Environment
Copy `.env.example` to `.env` and update values:
```bash
copy .env.example .env
```

Update these values in `.env`:
- `DATABASE_URL`: Your PostgreSQL connection string
- `SECRET_KEY`: A secure random string for JWT

### 4. Setup PostgreSQL Database
Create a database named `vortriq`:
```sql
CREATE DATABASE vortriq;
```

### 5. Run the Server
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 6. Access API Documentation
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Project Structure
```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI application
│   ├── config.py            # Settings management
│   ├── database.py          # Database connection
│   ├── api/
│   │   ├── __init__.py
│   │   ├── deps.py          # Dependencies (auth, db)
│   │   └── routes/
│   │       ├── __init__.py
│   │       └── auth.py      # Auth endpoints
│   ├── core/
│   │   ├── __init__.py
│   │   └── security.py      # JWT & password hashing
│   ├── models/
│   │   ├── __init__.py
│   │   └── user.py          # SQLAlchemy models
│   ├── schemas/
│   │   ├── __init__.py
│   │   └── user.py          # Pydantic schemas
│   └── services/
│       ├── __init__.py
│       └── user.py          # Business logic
├── alembic/                  # Database migrations
├── requirements.txt
├── .env.example
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User login (returns JWT)
- `GET /api/v1/auth/me` - Get current user profile
- `GET /api/v1/auth/verify` - Verify JWT token

### Health
- `GET /` - Root endpoint
- `GET /health` - Health check
