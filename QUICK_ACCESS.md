# VORTRIQ Quick Access Guide

## 🚀 Server Status (Current)

| Service | URL | Status |
|---------|-----|--------|
| **Frontend App** | http://localhost:3000 | ✅ Running |
| **Backend API** | http://127.0.0.1:8001 | ✅ Running |
| **API Docs** | http://127.0.0.1:8001/docs | ✅ Available |
| **Health Check** | http://127.0.0.1:8001/health | ✅ 200 OK |

---

## 🔐 Login Credentials

### Admin Account (for testing)
```
Email/Username: admin
Password: admin123
```

### Create New Account
Visit: http://localhost:3000/register

---

## 📍 Key Pages

### User Features
| Page | URL | Features |
|------|-----|----------|
| Dashboard | http://localhost:3000 | Overview, progress, recommendations |
| Learning | http://localhost:3000/learning | 50 learning scenarios with language filter |
| Practice | http://localhost:3000/practice | 34 practice scenarios with difficulty |
| Challenge | http://localhost:3000/challenge | 193 challenge scenarios |
| Projects | http://localhost:3000/projects | 20 project challenges |
| Leaderboard | http://localhost:3000/leaderboard | Rankings (8 types) |
| Achievements | http://localhost:3000/achievements | Badges and XP |
| Profile | http://localhost:3000/profile | User settings and stats |

### Admin Features
| Page | URL | Features |
|------|-----|----------|
| Admin Dashboard | http://localhost:3000/admin | Analytics overview |
| User Management | http://localhost:3000/admin/users | Ban/admin toggle |
| Scenario Management | http://localhost:3000/admin/scenarios | Edit scenarios |
| **Import Scenarios** | http://localhost:3000/admin/import-scenarios | **NEW: Upload JSON** |
| Projects Management | http://localhost:3000/admin/projects | Edit projects |
| Achievements Management | http://localhost:3000/admin/achievements | Edit badges |

---

## 🧪 Testing Checklist

### Core Features to Test
- [ ] **Login/Register** - Create new account and log in
- [ ] **Learning Mode** - Solve a learning scenario
- [ ] **Language Filter** - Select Python, JavaScript, Java, C++
- [ ] **Theme Toggle** - Switch between light/dark mode
- [ ] **Progress Tracking** - Verify XP and level increase
- [ ] **Leaderboard** - Check rankings (Global, Weekly, Skills)
- [ ] **Achievements** - Verify badge awards
- [ ] **Projects** - View and filter project challenges

### Admin Features to Test
- [ ] **Import Scenarios** - Upload scenarios.json file
- [ ] **Verify Import** - Check scenarios appear in all modes
- [ ] **User Management** - Toggle admin, ban user
- [ ] **Analytics** - View dashboard charts
- [ ] **Scenario Management** - Edit existing scenario

### Language Filter Test (Backend API)
```bash
# Get scenarios in Python only
curl "http://127.0.0.1:8001/api/v1/scenarios?language=python"

# Get scenarios in JavaScript only
curl "http://127.0.0.1:8001/api/v1/scenarios?language=javascript"

# Get all scenarios
curl "http://127.0.0.1:8001/api/v1/scenarios"
```

---

## 📊 API Endpoints - Most Useful

### Scenarios
```
GET    /api/v1/scenarios                    # List all scenarios
GET    /api/v1/scenarios/{id}               # Get scenario details
GET    /api/v1/scenarios?language=python    # Filter by language
GET    /api/v1/scenarios?mode=learning      # Filter by mode
```

### Progress & Analytics
```
GET    /api/v1/progress/user/{user_id}     # User progress
GET    /api/v1/progress/analytics           # Overall analytics
GET    /api/v1/progress/stats               # User statistics
```

### Leaderboards
```
GET    /api/v1/leaderboards/global          # Global rankings
GET    /api/v1/leaderboards/weekly          # Weekly rankings
GET    /api/v1/leaderboards/skills/{skill}  # Skill-specific rankings
```

### Admin Import
```
POST   /api/v1/admin/import-scenarios       # Upload scenarios JSON
GET    /api/v1/admin/import-status          # Check import history
```

---

## 🎯 Sample Test Scenarios

### Test Learning Scenario
1. Go to http://localhost:3000/learning
2. Select any scenario
3. Solve in editor
4. Submit solution
5. Verify XP awarded (check leaderboard)

### Test Admin Import
1. Go to http://localhost:3000/admin/import-scenarios
2. Create scenarios.json (see format below)
3. Upload file
4. Go to Learning page
5. Verify new scenarios visible with language filter

**Sample scenarios.json:**
```json
{
  "scenarios": [
    {
      "title": "New Scenario",
      "description": "Test scenario",
      "mode": "learning",
      "language": "python",
      "difficulty": 1,
      "starter_code": "# Your code here",
      "solution_code": "result = 42",
      "explanation": "Simple test",
      "expected_output": "42",
      "test_cases": "[{\"input\": \"\", \"expected\": \"42\"}]"
    }
  ]
}
```

---

## 🛠️ Troubleshooting

### Backend Not Responding
```bash
# Check if running
curl http://127.0.0.1:8001/health

# If not running, restart:
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

### Frontend Not Loading
```bash
# Check if running
curl http://localhost:3000

# If not running, restart:
cd frontend
npm run dev
```

### Database Issues
```bash
# Reset database (WARNING: DELETES ALL DATA)
cd backend
rm vortriq.db
python -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

### Theme Not Persisting
- Clear browser cache (Ctrl+Shift+Delete)
- Check browser localStorage: DevTools → Application → LocalStorage

### Language Filter Not Working
- Verify scenarios have `language` field set
- Check API: `curl "http://127.0.0.1:8001/api/v1/scenarios?language=python"`

---

## 📈 Monitoring

### View Backend Logs
```bash
tail -f backend/logs/app.log
```

### View API Documentation
- **Swagger UI**: http://127.0.0.1:8001/docs
- **ReDoc**: http://127.0.0.1:8001/redoc

### Check Database
```bash
cd backend
sqlite3 vortriq.db
> SELECT COUNT(*) FROM scenarios;
# Should show 277
> .tables
# Should show all 13+ tables
```

---

## 🚨 Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Port 8001 in use | `lsof -i :8001` then kill process, or use different port |
| Port 3000 in use | `lsof -i :3000` then kill process, or use different port |
| Theme not changing | Clear localStorage: DevTools → Application → Storage → Local Storage |
| Language filter missing | Ensure scenarios have `language` field in database |
| Admin import failing | Check JSON format matches sample schema |
| Redis connection error | This is expected in development (uses fallback) |
| CORS error | Backend is configured, check API_CORS_ORIGINS |

---

## 🔄 Full Server Restart

```bash
# Terminal 1: Start Backend
cd "v:\Documents\VS CODE\VORTRIQ\backend"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8001

# Terminal 2: Start Frontend
cd "v:\Documents\VS CODE\VORTRIQ\frontend"
npm run dev

# Then open: http://localhost:3000
```

---

## 📋 System Information

- **Backend**: FastAPI (Python 3.10)
- **Frontend**: Next.js 14.2.35 (TypeScript + React)
- **Database**: SQLite (development) / PostgreSQL (production ready)
- **Cache**: In-process (Redis optional)
- **Total Scenarios**: 277
- **Total Projects**: 20
- **Total API Endpoints**: 73+

---

## ✅ Pre-Launch Checklist

- [x] Backend running on port 8001
- [x] Frontend running on port 3000
- [x] Database initialized with 277 scenarios
- [x] Admin user created (admin/admin123)
- [x] All API endpoints responding
- [x] Theme system working
- [x] Language filtering working
- [x] Admin import system working

**Status: READY FOR PRODUCTION DEPLOYMENT**

---

**Last Updated:** April 8, 2026  
**Version:** 1.0.0  
**Environment:** Development Ready → Production Ready
