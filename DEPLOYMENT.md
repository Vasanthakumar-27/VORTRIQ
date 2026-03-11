# VORTRIQ Deployment Guide

## Architecture

| Layer    | Service          | Notes                                 |
|----------|------------------|---------------------------------------|
| Frontend | Vercel           | Next.js 14, automatic CI/CD           |
| Backend  | Render.com       | FastAPI + uvicorn, free tier          |
| Database | Render PostgreSQL| Free managed Postgres (or Supabase)   |
| Sandbox  | Docker (runtime) | Python execution isolated container   |

---

## 1 — Prerequisites

- [Render.com](https://render.com) account (free)
- [Vercel](https://vercel.com) account (free)
- GitHub repo with the VORTRIQ monorepo

---

## 2 — Backend on Render

### Option A — Blueprint (recommended)

1. Push `render.yaml` to your repo root.
2. In Render dashboard → **New** → **Blueprint** → connect your repo.
3. Render auto-creates the web service + PostgreSQL database.
4. Set the missing env var in the service dashboard:
   - `FRONTEND_URL` → your Vercel URL, e.g. `https://vortriq.vercel.app`
5. Deploy.

### Option B — Manual

1. **New Web Service** → connect repo → root directory `backend`.
2. Build command: `pip install -r requirements.txt`
3. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Add all environment variables from `backend/.env.example`.

### Generate a SECRET_KEY

```bash
openssl rand -hex 32
```

---

## 3 — Frontend on Vercel

1. **New Project** → import repo → framework preset **Next.js**.
2. Root directory: `frontend`
3. Add environment variable:
   - `NEXT_PUBLIC_API_URL` → your Render backend URL, e.g. `https://vortriq-backend.onrender.com`
4. Deploy.

### Custom domain (optional)

In Vercel → Domains → add your domain and follow DNS instructions.
Update `FRONTEND_URL` in the Render service to match.

---

## 4 — Database migrations

After the first deploy, run Alembic migrations:

```bash
# From the Render service shell (Dashboard → Shell tab)
alembic upgrade head
```

Or via `render.yaml`, add a one-off job:

```yaml
  - type: job
    name: vortriq-migrate
    runtime: python
    rootDir: backend
    buildCommand: pip install -r requirements.txt
    startCommand: alembic upgrade head
```

---

## 5 — Code Execution Sandbox

The sandbox uses Docker at runtime.  
Render free tier does not support Docker-in-Docker.

**Options for code execution in production:**

| Option            | Notes                                              |
|-------------------|----------------------------------------------------|
| Render paid tier  | Enables Docker socket access                       |
| Railway.app       | Native Docker support, generous free tier          |
| Self-hosted VPS   | Full control, recommended for production at scale  |
| Disable execution | Set `EXECUTION_TIMEOUT=0` to skip Docker; returns error gracefully |

To build the sandbox image:

```bash
cd backend
docker build -t vortriq-sandbox -f Dockerfile .
```

---

## 6 — Health check

Backend health endpoint: `GET /health`

Expected response:
```json
{
  "status": "healthy",
  "service": "VORTRIQ API",
  "environment": "production",
  "database": "connected"
}
```

---

## 7 — Environment variables reference

### Backend (`backend/.env`)

| Variable              | Required | Example                        |
|-----------------------|----------|--------------------------------|
| `DATABASE_URL`        | Yes      | `postgresql://user:pass@host/db` |
| `SECRET_KEY`          | Yes      | 64-char hex string             |
| `APP_ENVIRONMENT`     | Yes      | `production`                   |
| `FRONTEND_URL`        | Yes      | `https://vortriq.vercel.app`   |
| `EXECUTION_TIMEOUT`   | No       | `10`                           |
| `MAX_OUTPUT_SIZE`     | No       | `50000`                        |
| `MEMORY_LIMIT_MB`     | No       | `128`                          |
| `RATE_LIMIT_DEFAULT`  | No       | `60/minute`                    |
| `RATE_LIMIT_EXECUTION`| No       | `10/minute`                    |
| `RATE_LIMIT_AUTH`     | No       | `20/minute`                    |

### Frontend (`frontend/.env.local`)

| Variable              | Required | Example                                       |
|-----------------------|----------|-----------------------------------------------|
| `NEXT_PUBLIC_API_URL` | Yes      | `https://vortriq-backend.onrender.com`        |
