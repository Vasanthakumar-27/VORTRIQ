# VORTRIQ

**Real-World Capability Training Platform for Software Engineers**

VORTRIQ (VOR-trik) bridges the gap between tutorials and real-world engineering. It's not a basic coding practice site or just interview prep — it focuses on building real engineering competence through debugging simulations, progressive difficulty, and performance tracking.

## Version 1 Focus

- **Language**: Python
- **Domain**: Backend debugging simulations

## Tech Stack

### Frontend
- Next.js 14 (TypeScript, App Router)
- Tailwind CSS
- React Hook Form + Zod validation

### Backend
- FastAPI (Python)
- SQLAlchemy ORM
- PostgreSQL

### Authentication
- JWT-based authentication
- Bcrypt password hashing

## Project Structure

```
VORTRIQ/
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── api/            # API routes
│   │   ├── core/           # Security & utilities
│   │   ├── models/         # SQLAlchemy models
│   │   ├── schemas/        # Pydantic schemas
│   │   ├── services/       # Business logic
│   │   ├── config.py       # Settings
│   │   ├── database.py     # DB connection
│   │   └── main.py         # FastAPI app
│   ├── alembic/            # DB migrations
│   ├── requirements.txt
│   └── README.md
│
├── frontend/               # Next.js frontend
│   ├── src/
│   │   ├── app/           # Pages (App Router)
│   │   ├── components/    # React components
│   │   ├── contexts/      # React contexts
│   │   ├── lib/           # API client
│   │   └── types/         # TypeScript types
│   ├── package.json
│   └── README.md
│
└── README.md               # This file
```

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL 14+

### Backend Setup

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Create .env file
copy .env.example .env
# Edit .env with your database credentials

# Create PostgreSQL database
# CREATE DATABASE vortriq;

# Run server
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Create environment file
copy .env.local.example .env.local

# Run development server
npm run dev
```

### Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

### Quick Run Commands

**Terminal 1 - Backend:**
```bash
cd backend
..\\.venv\\Scripts\\activate  # Windows
# source ../.venv/bin/activate  # Linux/Mac
uvicorn app.main:app --reload --port 8000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

## Month 1 Milestone ✔

- [x] Backend setup with FastAPI
- [x] PostgreSQL database connection
- [x] User model with SQLAlchemy
- [x] JWT authentication system
- [x] Register endpoint
- [x] Login endpoint
- [x] Protected route example (/api/v1/auth/me)
- [x] Clean project structure
- [x] Next.js frontend setup
- [x] Login & Register pages
- [x] User dashboard
- [x] API client with Axios
- [x] Auth context for state management

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login (returns JWT) |
| GET | `/api/v1/auth/me` | Get current user |
| GET | `/api/v1/auth/verify` | Verify JWT token |

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Root endpoint |
| GET | `/health` | Health check |

## Environment Variables

### Backend (.env)
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/vortriq
SECRET_KEY=your-super-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Coming in Future Months

- **Month 2**: Code editor integration, Python execution engine
- **Month 3**: Learning mode exercises
- **Month 4**: Practice mode scenarios
- **Month 5**: Challenge mode with timing
- **Month 6**: Performance tracking dashboard

## License

MIT License
