# VORTRIQ Implementation Plan - Quick Reference

## 📊 At a Glance

**Total Scope**: 69 actionable tasks across 4 weeks  
**Total Effort**: 80-97 hours (recommend 2 developers, full-time)  
**Risk Level**: 🔴 HIGH (Week 1 critical fixes), then 🟡 MEDIUM  
**Launch Readiness**: May 4, 2026

---

## 🎯 Quick Task Lookup

### Week 1: Critical Fixes (13-17 hours)

| Task | Category | Effort | Status | File(s) |
|------|----------|--------|--------|---------|
| **#2** | Replace soft migrations with Alembic | 3h | todo | `backend/alembic/versions/` |
| **#3** | Add logging to migrations | 2h | todo | `backend/app/main.py` |
| **#4** | Test migration scenarios | 3h | todo | `backend/tests/test_migrations.py` |
| **#6** | Add truncation warning to API response | 2h | todo | `backend/app/schemas/execution.py` |
| **#7** | Update python_runner for truncation tracking | 2h | todo | `backend/app/execution/python_runner.py` |
| **#8** | Update frontend truncation warning | 2h | todo | `frontend/src/components/ExecutionResult.tsx` |
| **#10** | Create migration to drop denormalized columns | 2h | todo | `backend/alembic/versions/` |
| **#11** | Update SubmissionService to fetch on-demand | 2h | todo | `backend/app/services/submission_service.py` |
| **#12** | Update submission routes | 1h | todo | `backend/app/api/routes/submissions.py` |

### Week 2: Performance (17-22 hours)

| Task | Category | Effort | Status | File(s) |
|------|----------|--------|--------|---------|
| **#14-15** | Create database index migration | 2h | todo | `backend/alembic/versions/` |
| **#16** | Write index performance tests | 3h | todo | `backend/tests/test_performance.py` |
| **#18** | Add redis to requirements | 0.5h | todo | `backend/requirements.txt` |
| **#19** | Create Redis cache wrapper | 4h | todo | `backend/app/cache/redis_cache.py` |
| **#20** | Refactor scenario cache to use Redis | 3h | todo | `backend/app/services/scenario.py` |
| **#21** | Add Redis cache tests | 2h | todo | `backend/tests/test_redis_cache.py` |
| **#23** | Create output normalization utility | 3h | todo | `backend/app/utils/output_comparison.py` |
| **#24-26** | Update scenario evaluation logic | 2h | todo | `backend/app/services/scenario.py` |
| **#27** | Write comparison edge case tests | 2h | todo | `backend/tests/test_output_comparison.py` |

### Week 3: Content Expansion (19-25 hours)

| Task | Category | Effort | Status | File(s) |
|------|----------|--------|--------|---------|
| **#29-32** | Exception Handling Pack (3 scenarios) | 6h | todo | `content/learning_questions.json` |
| **#34-37** | File I/O Pack (3 scenarios) | 6h | todo | `content/practice_questions.json` |
| **#39-42** | Performance Pack (3 scenarios) | 6h | todo | `content/challenge_questions.json` |
| **Integration Testing** | Verify all content loads correctly | 3h | todo | `backend/tests/test_scenarios.py` |

### Week 4: UX & Polish (14-18 hours)

| Task | Category | Effort | Status | File(s) |
|------|----------|--------|--------|---------|
| **#44** | Design ScenarioIssue model | 2h | todo | `backend/app/models/scenario_issue.py` |
| **#45** | Create issue migration | 1h | todo | `backend/alembic/versions/` |
| **#46** | Implement issue_service | 3h | todo | `backend/app/services/issue_service.py` |
| **#47** | Add report endpoint | 2h | todo | `backend/app/api/routes/scenarios.py` |
| **#48** | Admin dashboard for issues | 2h | todo | `backend/app/api/routes/admin.py` |
| **#49** | Frontend Report button | 1h | todo | `frontend/src/app/challenge/[id]/page.tsx` |
| **#51-54** | Add intermediate difficulty levels | 3h | todo | `backend/app/models/scenario.py` |
| **#56-59** | Document achievement calculations | 2h | todo | `backend/docs/achievement_spec.md` |

### Infrastructure & Testing (10-15 hours)

| Task | Category | Effort | Status | File(s) |
|------|----------|--------|--------|---------|
| **#61** | Comprehensive migration test suite | 3h | todo | `backend/tests/test_migrations.py` |
| **#62** | Code execution integration tests | 3h | todo | `backend/tests/test_execution.py` |
| **#63** | Scenario evaluation tests | 2h | todo | `backend/tests/test_scenario_evaluation.py` |
| **#64** | Load test database indexes | 2h | todo | `backend/tests/test_perf_load.py` |
| **#66-69** | Update documentation | 3h | todo | `README.md`, `docs/` |

---

## 🚀 Pre-Week Checklist

Before starting Week 1, ensure:

- [ ] Current branch is fully tested and merged
- [ ] Database backed up (create full dump: `pg_dump vortriq > backup.sql`)
- [ ] Team has read IMPLEMENTATION_PLAN.md
- [ ] Two developers assigned (suggest: 1 backend, 1 frontend + content)
- [ ] Redis server available (or plan for Docker Redis image)
- [ ] Alembic environment properly configured
- [ ] All tests currently passing (`pytest backend/tests/ -v`)

---

## 🔧 Parallel Work Paths

### Path A: Backend Critical Fixes (1-2 devs)
**Week 1: Mon-Fri**
- Monday: Tasks #2-4 (Alembic migration)
- Tuesday-Wed: Tasks #6-8 (Output truncation)
- Thursday-Fri: Tasks #10-12 (Denormalization)

**Week 2: Mon-Fri**
- Monday: Tasks #14-16 (Database indexes)
- Tuesday-Fri: Tasks #18-21 (Redis cache)
- Wed-Fri: Tasks #23-27 (Output normalization)

### Path B: Content Questions (1 dev)
**Week 3: Mon-Fri** (can start once Week 2 tests pass)
- Monday: Tasks #29-32 (Exception handling)
- Tuesday: Tasks #34-37 (File I/O)
- Wednesday: Tasks #39-42 (Performance)
- Thursday-Fri: Integration testing

### Path C: Frontend & UX (1 dev)
**Week 4: Mon-Fri** (can start after Week 3 content)
- Monday: Tasks #44-49 (Issue reporting)
- Tuesday: Tasks #51-54 (Difficulty levels)
- Wednesday-Fri: Tasks #56-59 + cleanup

---

## 🧪 Testing Strategy

### Unit Tests (by task)
- Migration tests: Task #4
- Output comparison: Task #27
- Redis cache: Task #21
- Index performance: Task #16

### Integration Tests (Week 4)
- Migration → scenario evaluation pipeline
- Redis fallback when unavailable
- Content loading with new question packs
- Issue reporting workflow

### Load Tests (Before Launch)
- 1000 concurrent users
- P99 latency < 200ms
- Memory stable after 1hr load

---

## 💾 Backup & Rollback Strategy

### Before Week 1
```bash
# Backup database
pg_dump vortriq > backups/pre_week1_backup.sql

# Backup code
git tag v0.1_before_critical_fixes
git push origin v0.1_before_critical_fixes
```

### Rollback procedure (if needed)
```bash
# Database
psql vortriq < backups/pre_week1_backup.sql

# Code
git reset --hard v0.1_before_critical_fixes
```

---

## 📋 Daily Standup Template

**Every team meeting**, track:
- [ ] Tasks completed since yesterday
- [ ] Current task in progress
- [ ] Blockers/dependencies
- [ ] Status: On track / At risk / Off track
- [ ] ETA for next milestone

Example:
```
Day 5 (Fri, Apr 11):
✓ Completed: Code truncation fix integration
◐ In Progress: Frontend warning display (80% done)
⚠ Blocker: Waiting for redis.txt dependency list from lead
Status: ON TRACK (1 day ahead)
Next: Finish frontend display Mon morning
```

---

## 🎯 Success Metrics (Week by Week)

### Week 1 Complete ✓
- [ ] All Alembic migrations run cleanly
- [ ] Code execution tests pass 100%
- [ ] Database schema passes integrity check
- [ ] Zero data loss/corruption

### Week 2 Complete ✓
- [ ] All index queries use indexes (no seq scans)
- [ ] Redis cache provides 10x faster queries
- [ ] Output comparison handles all edge cases
- [ ] Performance tests all pass

### Week 3 Complete ✓
- [ ] 9 new scenarios loaded without errors
- [ ] All difficulty levels show in frontend
- [ ] Question content reviewed by team
- [ ] Feedback integrated

### Week 4 Complete ✓
- [ ] Issue reporting working end-to-end
- [ ] Achievement system documented
- [ ] Intermediate difficulties available
- [ ] All documentation updated

### Launch Ready ✓
- [ ] All 69 tasks completed
- [ ] 95%+ test coverage
- [ ] Load test: 1000 users < 200ms P99
- [ ] Zero critical bugs in staging
- [ ] Product sign-off obtained

---

## 📞 Decision Points & Escalations

### When to escalate
- Schema change breaks existing data
- Performance regression > 10%
- Redis unavailable affects 20%+ users
- Content review finds inaccurate scenario

### Decision authority
- **Technical**: Lead developer (database, caching, performance)
- **Content**: Curriculum lead (questions, difficulty levels)
- **Product**: PM (feature scope, timeline adjustments)

---

## 🎓 Knowledge Transfer

### Handoff Documents
Create after each week:
- [ ] Week 1: Migration runbook for future DBAs
- [ ] Week 2: Redis setup & troubleshooting guide
- [ ] Week 3: Question authoring template
- [ ] Week 4: Admin issue management guide

### Team Training
- [ ] All devs understand soft migration → Alembic switch
- [ ] All devs can run Redis locally
- [ ] QA understands output comparison rules
- [ ] Content team can add questions independently

---

## 💡 Pro Tips

1. **Run migrations in staging first** before production
2. **Test Redis fallback** (kill redis during test)
3. **Load test after Week 2** to catch perf issues early
4. **Content QA is data QA** (typos, missing hints)
5. **Keep daily backups** during critical weeks

---

## 📞 Next Steps

1. Open IMPLEMENTATION_PLAN.md (detailed specs)
2. Assign tasks to developers
3. Set up testing infrastructure
4. Create Jira/GitHub issues from tasks
5. Kick off Week 1 Monday 9am
6. Daily standup same time each day

**Questions?** Reference the detailed plan or ask senior dev.

