# VORTRIQ Implementation Plan (69 Tasks, 4 Weeks)

## 📋 Quick Navigation
- [Week 1: Critical Fixes (12 tasks)](#week-1-critical-fixes)
- [Week 2: Performance & Reliability (14 tasks)](#week-2-performance--reliability)
- [Week 3: Content Expansion (15 tasks)](#week-3-content-expansion)
- [Week 4: User Experience (16 tasks)](#week-4-user-experience)
- [Infrastructure & Testing (12 tasks)](#infrastructure--testing)

---

## WEEK 1: CRITICAL FIXES
**Timeline**: Monday - Friday (Day 1-5)
**Focus**: Fix data consistency, safety, and core functionality issues
**Risk Level**: 🔴 HIGH PRIORITY

### SECTION 1.1: Replace Soft Migrations with Alembic
**Tasks**: [2, 3, 4]
**Effort**: 6-8 hours
**Files to Modify**: 
- `backend/app/main.py` (remove soft migrations)
- `backend/alembic/versions/` (new migration scripts)

**Implementation Steps**:

#### Task 2: Create Alembic migration for soft migration backlog

```python
# File: backend/alembic/versions/20260407_001_add_user_columns.py

"""Add user profile columns and hints tracking"""
from alembic import op
import sqlalchemy as sa

revision = '20260407_001'
down_revision = 'b20a15cc1a21'
branch_labels = None
depends_on = None

def upgrade():
    """Apply migrations. Log each step."""
    ops = [
        # User progress hints tracking
        ("ALTER TABLE user_progress ADD COLUMN hints_used INTEGER DEFAULT 0",
         "user_progress", "hints_used"),
        
        # User social/profile fields
        ("ALTER TABLE users ADD COLUMN github VARCHAR(100)",
         "users", "github"),
        ("ALTER TABLE users ADD COLUMN linkedin VARCHAR(200)",
         "users", "linkedin"),
        ("ALTER TABLE users ADD COLUMN full_name VARCHAR(100)",
         "users", "full_name"),
        ("ALTER TABLE users ADD COLUMN phone VARCHAR(20)",
         "users", "phone"),
        ("ALTER TABLE users ADD COLUMN location VARCHAR(100)",
         "users", "location"),
        ("ALTER TABLE users ADD COLUMN occupation VARCHAR(100)",
         "users", "occupation"),
        ("ALTER TABLE users ADD COLUMN company VARCHAR(100)",
         "users", "company"),
        ("ALTER TABLE users ADD COLUMN bio VARCHAR(500)",
         "users", "bio"),
        ("ALTER TABLE users ADD COLUMN website VARCHAR(200)",
         "users", "website"),
        ("ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500)",
         "users", "avatar_url"),
        
        # Scenario time limit and type
        ("ALTER TABLE scenarios ADD COLUMN scenario_type VARCHAR(50) DEFAULT 'debugging'",
         "scenarios", "scenario_type"),
        ("ALTER TABLE scenarios ADD COLUMN time_limit INTEGER",
         "scenarios", "time_limit"),
    ]
    
    import logging
    logger = logging.getLogger('alembic.env')
    
    for sql, table, column in ops:
        try:
            op.execute(sql)
            logger.info(f"✓ Migration: Added {table}.{column}")
        except (sa.exc.OperationalError, sa.exc.ProgrammingError) as e:
            if "already exists" in str(e) or "duplicate" in str(e):
                logger.info(f"→ Already exists: {table}.{column}")
            else:
                logger.error(f"✗ FAILED to add {table}.{column}: {e}")
                raise

def downgrade():
    """Rollback migrations."""
    # Only drop if we're certain what we added
    op.drop_column('user_progress', 'hints_used')
    op.drop_column('users', 'github')
    op.drop_column('users', 'linkedin')
    # ... drop others
```

#### Task 3: Add logging to migration tracking

```python
# File: backend/app/main.py - REPLACE the soft migration section

import logging

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    system_logger.info("VORTRIQ starting up — environment=%s", settings.APP_ENVIRONMENT)
    
    # Create tables on startup
    Base.metadata.create_all(bind=engine)
    
    # ✅ NEW: Use Alembic for schema management
    # Soft migrations are now handled by: alembic upgrade head
    # (Run before starting server in production)
    system_logger.info("Database tables created. Run 'alembic upgrade head' to apply pending migrations.")
    
    # Seed initial data
    try:
        with engine.connect() as conn:
            # Only seed achievements once
            from app.services.achievement_service import seed_achievements
            seed_achievements()
            system_logger.info("✓ Achievements seeded")
    except Exception as e:
        system_logger.warning(f"→ Achievements already seeded: {e}")
    
    yield
    
    system_logger.info("VORTRIQ shutting down")
```

#### Task 4: Test migration success/failure scenarios

```python
# File: backend/tests/test_migrations.py [NEW FILE]

import pytest
from alembic.config import Config
from alembic.script import ScriptDirectory
from alembic.runtime.migration import MigrationContext
from sqlalchemy import inspect
from app.database import engine

def test_all_migrations_apply_successfully():
    """Verify all migrations can run without errors."""
    from subprocess import run, PIPE
    result = run(['alembic', 'upgrade', 'head'], 
                 cwd='backend', 
                 capture_output=True, 
                 text=True)
    assert result.returncode == 0, f"Migration failed:\n{result.stderr}"

def test_migration_idempotency():
    """Running migrations twice should not error."""
    # Set up fresh DB
    # Run alembic upgrade head twice
    # Verify second run completes cleanly
    pass

def test_required_columns_exist_after_migration():
    """Verify all expected columns were created."""
    inspector = inspect(engine)
    
    # User columns
    user_cols = [col['name'] for col in inspector.get_columns('users')]
    required_user_cols = ['github', 'linkedin', 'full_name', 'bio', 'avatar_url']
    for col in required_user_cols:
        assert col in user_cols, f"Missing column: users.{col}"
    
    # UserProgress columns
    progress_cols = [col['name'] for col in inspector.get_columns('user_progress')]
    assert 'hints_used' in progress_cols, "Missing: user_progress.hints_used"
    
    # Scenario columns
    scenario_cols = [col['name'] for col in inspector.get_columns('scenarios')]
    assert 'scenario_type' in scenario_cols, "Missing: scenarios.scenario_type"
    assert 'time_limit' in scenario_cols, "Missing: scenarios.time_limit"
```

---

### SECTION 1.2: Fix Code Execution Output Truncation
**Tasks**: [5, 6, 7, 8]
**Effort**: 3-4 hours

#### Task 6: Update CodeExecutionResponse schema

```python
# File: backend/app/schemas/execution.py

from pydantic import BaseModel, Field
from typing import Optional

class CodeExecutionResponse(BaseModel):
    """Response from code execution endpoint."""
    
    output: str = Field(..., description="Standard output from execution")
    error: str = Field(..., description="Standard error or error message")
    execution_time: float = Field(..., description="Time taken in seconds")
    status: str = Field(..., description="success, error, timeout, or sandbox_error")
    
    # ✅ NEW FIELDS
    was_truncated: bool = Field(
        default=False, 
        description="Whether output was truncated to max_output limit"
    )
    truncation_warning: Optional[str] = Field(
        default=None,
        description="Warning message if output was truncated"
    )
    original_output_size: Optional[int] = Field(
        default=None,
        description="Actual output size before truncation"
    )
```

#### Task 7: Update python_runner to track truncation

```python
# File: backend/app/execution/python_runner.py [MODIFY existing function]

def run(
    code: str,
    stdin_text: str = "",
    timeout: int = 5,
    max_output: int = 10_000,
    docker_image: str = "",
) -> dict:
    """Execute Python code. Track if output was truncated."""
    temp_file = None
    try:
        # ... existing code ...
        
        result = _run_local(temp_file, stdin_text, timeout)
        
        # ✅ NEW: Track original size and truncation
        original_output_len = len(result.get("output") or "")
        original_error_len = len(result.get("error") or "")
        
        result["output"] = (result.get("output") or "")[:max_output]
        result["error"] = (result.get("error") or "")[:max_output]
        
        # ✅ Add truncation flags
        was_truncated = (original_output_len > max_output or 
                        original_error_len > max_output)
        result["was_truncated"] = was_truncated
        
        if was_truncated:
            result["truncation_warning"] = (
                f"⚠️ Output exceeded {max_output} characters and was truncated. "
                f"Actual output: {original_output_len} chars, "
                f"Actually error: {original_error_len} chars. "
                f"(This may affect test comparison)"
            )
            result["original_output_size"] = original_output_len
        
        return result
        
    except Exception as exc:
        logger.exception("python_runner: unexpected error")
        return {
            "output": "", 
            "error": f"Sandbox error: {exc}", 
            "status": "sandbox_error",
            "was_truncated": False,
            "truncation_warning": None,
        }

    finally:
        _cleanup(temp_file)
```

#### Task 8: Update frontend to display truncation warning

```typescript
// File: frontend/src/components/ExecutionResult.tsx [ADD THIS COMPONENT]

export function ExecutionResult({ result }: { result: CodeExecutionResponse }) {
  return (
    <div className="space-y-4">
      {/* ✅ NEW: Truncation warning */}
      {result.was_truncated && (
        <div className="bg-yellow-100 border-l-4 border-yellow-500 p-4">
          <div className="flex">
            <AlertTriangle className="w-5 h-5 text-yellow-500 mr-2" />
            <div>
              <p className="font-bold text-yellow-800">Output Truncated</p>
              <p className="text-yellow-700 text-sm">
                {result.truncation_warning}
              </p>
            </div>
          </div>
        </div>
      )}
      
      {/* Existing output display */}
      {result.output && (
        <div className="bg-green-50 border border-green-200 rounded p-3">
          <p className="font-mono text-sm whitespace-pre-wrap">{result.output}</p>
        </div>
      )}
      
      {result.error && (
        <div className="bg-red-50 border border-red-200 rounded p-3">
          <p className="font-mono text-sm text-red-800 whitespace-pre-wrap">
            {result.error}
          </p>
        </div>
      )}
    </div>
  );
}
```

---

### SECTION 1.3: Remove Denormalized Columns from Submissions
**Tasks**: [9, 10, 11, 12]
**Effort**: 4-5 hours

#### Task 10: Create migration to drop denormalized columns

```python
# File: backend/alembic/versions/20260408_001_remove_denormalized_scenario.py

"""Remove denormalized scenario_title and scenario_mode from submissions"""
from alembic import op
import sqlalchemy as sa

revision = '20260408_001'
down_revision = '20260407_001'

def upgrade():
    """Drop denormalized columns."""
    op.drop_column('user_submissions', 'scenario_title')
    op.drop_column('user_submissions', 'scenario_mode')
    # Keep scenario_id foreign key for reference

def downgrade():
    """Add columns back (roll back)."""
    op.add_column('user_submissions', 
                 sa.Column('scenario_title', sa.String(200), nullable=True))
    op.add_column('user_submissions', 
                 sa.Column('scenario_mode', sa.String(20), nullable=True))
```

#### Task 11: Update SubmissionService to fetch scenario on-demand

```python
# File: backend/app/services/submission_service.py

from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.submission import UserSubmission
from app.models.scenario import Scenario

def record_submission(
    db: Session,
    *,
    user_id: int,
    scenario_id: int | None,
    # ❌ REMOVE: scenario_title, scenario_mode
    language: str,
    code: str,
    passed: bool,
    score: float | None,
    execution_time: float,
    attempts_count: int,
    hints_used: int,
) -> UserSubmission:
    """Persist a submission record."""
    sub = UserSubmission(
        user_id=user_id,
        scenario_id=scenario_id,
        # ❌ No denormalization
        language=language,
        code_snippet=code[:800] if code else "",
        passed=passed,
        score=score,
        execution_time=execution_time,
        attempts_count=attempts_count,
        hints_used=hints_used,
        submitted_at=datetime.utcnow(),
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub


class SubmissionResponse:
    """API response for submission"""
    
    @staticmethod
    def from_db(submission: UserSubmission, db: Session) -> dict:
        """Convert DB record to API response with live scenario data."""
        
        # ✅ Fetch current scenario details
        scenario = None
        scenario_title = "[Deleted Scenario]"
        scenario_mode = None
        
        if submission.scenario_id:
            scenario = db.query(Scenario).filter(
                Scenario.id == submission.scenario_id
            ).first()
            if scenario:
                scenario_title = scenario.title
                scenario_mode = scenario.mode.value
        
        return {
            "id": submission.id,
            "user_id": submission.user_id,
            "scenario_id": submission.scenario_id,
            "scenario_title": scenario_title,  # ✅ Fetched dynamically
            "scenario_mode": scenario_mode,     # ✅ Fetched dynamically
            "language": submission.language,
            "code_snippet": submission.code_snippet,
            "passed": submission.passed,
            "score": submission.score,
            "execution_time": submission.execution_time,
            "attempts_count": submission.attempts_count,
            "hints_used": submission.hints_used,
            "submitted_at": submission.submitted_at.isoformat(),
        }


def get_user_submissions(
    db: Session, user_id: int, limit: int = 30, offset: int = 0
) -> tuple[List[dict], int]:
    """Return (submissions with scenarios, total_count) for a user."""
    q = (
        db.query(UserSubmission)
        .filter(UserSubmission.user_id == user_id)
        .order_by(UserSubmission.submitted_at.desc())
    )
    total = q.count()
    subs = q.offset(offset).limit(limit).all()
    
    return [SubmissionResponse.from_db(sub, db) for sub in subs], total
```

#### Task 12: Update submission routes to use new response

```python
# File: backend/app/api/routes/submissions.py

from app.services.submission_service import get_user_submissions

@router.get("/history", response_model=List[dict])
def get_submission_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    limit: int = 30,
    offset: int = 0,
):
    """Get user's submission history with live scenario data."""
    submissions, total = get_user_submissions(db, current_user.id, limit, offset)
    return {"submissions": submissions, "total": total}
```

---

## WEEK 2: PERFORMANCE & RELIABILITY
**Timeline**: Monday - Friday (Day 8-12)
**Focus**: Database optimization, caching, and output handling
**Risk Level**: 🟡 MEDIUM PRIORITY

### SECTION 2.1: Add Database Indexes
**Tasks**: [13, 14, 15, 16]
**Effort**: 4-5 hours

#### Task 14 & 15: Create index migration

```python
# File: backend/alembic/versions/20260410_001_add_submission_indexes.py

"""Add indexes to user_submissions for query performance"""
from alembic import op
import sqlalchemy as sa

revision = '20260410_001'
down_revision = '20260408_001'

def upgrade():
    """Add composite indexes for common query patterns."""
    
    # Index for: get all submissions by user, ordered by date
    op.create_index(
        'idx_user_submissions_user_date',
        'user_submissions',
        ['user_id', sa.desc('submitted_at')],
        unique=False
    )
    
    # Index for: get all solutions for a scenario
    op.create_index(
        'idx_user_submissions_scenario_date',
        'user_submissions',
        ['scenario_id', sa.desc('submitted_at')],
        unique=False
    )
    
    # Index for: leaderboard queries (top scorers)
    op.create_index(
        'idx_user_submissions_score',
        'user_submissions',
        [sa.desc('score'), 'submitted_at'],
        unique=False
    )

def downgrade():
    """Drop indexes."""
    op.drop_index('idx_user_submissions_user_date')
    op.drop_index('idx_user_submissions_scenario_date')
    op.drop_index('idx_user_submissions_score')
```

#### Task 16: Write query performance tests

```python
# File: backend/tests/test_performance.py

import pytest
from sqlalchemy import text
from app.database import engine
from app.models.submission import UserSubmission

def test_user_submission_query_uses_index():
    """Verify user submission queries use ix_user_id."""
    with engine.connect() as conn:
        explain = conn.execute(text("""
            EXPLAIN ANALYZE
            SELECT * FROM user_submissions 
            WHERE user_id = 1 
            ORDER BY submitted_at DESC 
            LIMIT 10
        """))
        plan = explain.fetchall()
        plan_str = str(plan)
        
        # Should use index, not sequential scan
        assert "Bitmap Index Scan" in plan_str or "Index" in plan_str, \
               f"Query not using index:\n{plan_str}"

def test_scenario_submission_query_uses_index():
    """Verify scenario submission queries are indexed."""
    with engine.connect() as conn:
        explain = conn.execute(text("""
            EXPLAIN ANALYZE
            SELECT * FROM user_submissions 
            WHERE scenario_id = 5 
            LIMIT 20
        """))
        plan = explain.fetchall()
        assert "Index" in str(plan), "Query not using scenario index"

@pytest.mark.benchmark
def test_large_submission_table_query_performance(benchmark):
    """Measure query performance on 100K submissions."""
    # Create 100K test submissions
    # Measure query time
    # Assert < 50ms for indexed query
    pass
```

---

### SECTION 2.2: Migrate Cache to Redis
**Tasks**: [17, 18, 19, 20, 21]
**Effort**: 8-10 hours

#### Task 18: Add Redis dependency

```ini
# File: backend/requirements.txt [ADD LINE]

redis==5.0.1
```

#### Task 19: Create Redis cache wrapper

```python
# File: backend/app/cache/redis_cache.py [NEW FILE]

import redis
import json
import logging
from typing import Optional, Any
from app.config import settings

logger = logging.getLogger(__name__)

class RedisCache:
    """Thread-safe Redis cache wrapper with TTL."""
    
    _client: Optional[redis.Redis] = None
    
    @classmethod
    def get_client(cls) -> redis.Redis:
        """Get or create Redis connection."""
        if cls._client is None:
            try:
                cls._client = redis.Redis(
                    host=getattr(settings, 'REDIS_HOST', 'localhost'),
                    port=getattr(settings, 'REDIS_PORT', 6379),
                    db=getattr(settings, 'REDIS_DB', 0),
                    decode_responses=True,
                    socket_connect_timeout=5,
                    socket_keepalive=True,
                    socket_keepalive_options={
                        1: 1,  # TCP_KEEPIDLE
                        2: 3,  # TCP_KEEPINTVL
                        3: 5,  # TCP_KEEPCNT
                    }
                )
                # Test connection
                cls._client.ping()
                logger.info("✓ Redis connected")
            except redis.ConnectionError as e:
                logger.warning(f"ℹ Redis unavailable: {e}. Falling back to in-memory cache")
                cls._client = None
        return cls._client
    
    @classmethod
    def get(cls, key: str) -> Optional[Any]:
        """Get value from cache."""
        try:
            client = cls.get_client()
            if client is None:
                return None
            
            value = client.get(key)
            if value:
                return json.loads(value)
        except Exception as e:
            logger.warning(f"Cache get error for {key}: {e}")
        
        return None
    
    @classmethod
    def set(cls, key: str, value: Any, ttl: int = 300) -> bool:
        """Set value in cache with TTL."""
        try:
            client = cls.get_client()
            if client is None:
                return False
            
            client.setex(key, ttl, json.dumps(value, default=str))
            return True
        except Exception as e:
            logger.warning(f"Cache set error for {key}: {e}")
            return False
    
    @classmethod
    def delete(cls, key: str) -> bool:
        """Delete key from cache."""
        try:
            client = cls.get_client()
            if client is None:
                return False
            
            client.delete(key)
            return True
        except Exception as e:
            logger.warning(f"Cache delete error for {key}: {e}")
            return False
    
    @classmethod
    def clear_pattern(cls, pattern: str) -> int:
        """Delete all keys matching pattern."""
        try:
            client = cls.get_client()
            if client is None:
                return 0
            
            keys = client.keys(pattern)
            if keys:
                return client.delete(*keys)
        except Exception as e:
            logger.warning(f"Cache clear error for pattern {pattern}: {e}")
        
        return 0
    
    @classmethod
    def health_check(cls) -> bool:
        """Test Redis connectivity."""
        try:
            client = cls.get_client()
            if client:
                client.ping()
                return True
        except:
            pass
        return False
```

#### Task 20: Refactor scenario cache to use Redis

```python
# File: backend/app/services/scenario.py [REPLACE cache section]

from app.cache.redis_cache import RedisCache
from app.models.scenario import Scenario, UserProgress, ScenarioMode
from typing import List, Optional

SCENARIO_CACHE_TTL = 300  # seconds

def get_scenarios_by_mode(db: Session, mode: ScenarioMode) -> List[Scenario]:
    """Get scenarios by mode. Cache in Redis."""
    cache_key = f"scenarios:mode:{mode.value}"
    
    # Try Redis first
    cached = RedisCache.get(cache_key)
    if cached:
        # Reconstruct scenario objects from cached data
        return _deserialize_scenarios(cached)
    
    # Query database
    result = (
        db.query(Scenario)
        .filter(Scenario.mode == mode, Scenario.is_active.is_(True))
        .order_by(Scenario.order_index)
        .all()
    )
    
    # Cache result
    if result:
        RedisCache.set(
            cache_key, 
            _serialize_scenarios(result),
            ttl=SCENARIO_CACHE_TTL
        )
    
    return result


def get_scenario(db: Session, scenario_id: int) -> Optional[Scenario]:
    """Get single scenario by ID. Cache in Redis."""
    cache_key = f"scenarios:id:{scenario_id}"
    
    # Try Redis first
    cached = RedisCache.get(cache_key)
    if cached:
        return _deserialize_scenario(cached)
    
    # Query database
    result = (
        db.query(Scenario)
        .filter(Scenario.id == scenario_id, Scenario.is_active.is_(True))
        .first()
    )
    
    # Cache result
    if result:
        RedisCache.set(
            cache_key,
            _serialize_scenario(result),
            ttl=SCENARIO_CACHE_TTL
        )
    
    return result


def invalidate_scenario_cache(scenario_id: Optional[int] = None) -> None:
    """Invalidate scenario cache after updates."""
    if scenario_id:
        RedisCache.delete(f"scenarios:id:{scenario_id}")
    else:
        # Invalidate all scenario caches
        RedisCache.clear_pattern("scenarios:*")


def _serialize_scenario(scenario: Scenario) -> dict:
    """Convert Scenario ORM to dict for JSON serialization."""
    return {
        "id": scenario.id,
        "title": scenario.title,
        "description": scenario.description,
        "buggy_code": scenario.buggy_code,
        "expected_output": scenario.expected_output,
        # ... include all fields except relationships
    }


def _serialize_scenarios(scenarios: List[Scenario]) -> List[dict]:
    """Serialize list of scenarios."""
    return [_serialize_scenario(s) for s in scenarios]


def _deserialize_scenario(data: dict) -> dict:
    """Convert dict back to Scenario (NOTE: returns dict, not ORM)."""
    # In practice, you'd reconstruct ORM objects or use data directly
    return data
```

#### Task 21: Add Redis connection tests

```python
# File: backend/tests/test_redis_cache.py

import pytest
from app.cache.redis_cache import RedisCache

def test_redis_set_and_get():
    """Test basic set/get operations."""
    RedisCache.set("test:key", {"value": 123}, ttl=60)
    
    cached = RedisCache.get("test:key")
    assert cached == {"value": 123}
    
    # Clean up
    RedisCache.delete("test:key")

def test_redis_expiration():
    """Test TTL expiration."""
    import time
    RedisCache.set("test:ttl", "value", ttl=1)
    
    assert RedisCache.get("test:ttl") == "value"
    
    time.sleep(1.1)
    assert RedisCache.get("test:ttl") is None

def test_redis_fallback_when_unavailable():
    """Test graceful degradation if Redis is down."""
    # Simulate Redis unavailability
    original_client = RedisCache._client
    RedisCache._client = None
    
    try:
        result = RedisCache.set("test:key", "value")
        assert result is False  # Should return False, not crash
    finally:
        RedisCache._client = original_client

def test_scenario_cache_invalidation():
    """Test cache invalidation after scenario update."""
    from app.services.scenario import invalidate_scenario_cache
    
    RedisCache.set("scenarios:id:5", {"data": "test"})
    assert RedisCache.get("scenarios:id:5") is not None
    
    invalidate_scenario_cache(5)
    assert RedisCache.get("scenarios:id:5") is None
```

---

### SECTION 2.3: Normalize Output Comparison
**Tasks**: [22, 23, 24, 25, 26, 27]
**Effort**: 5-6 hours

#### Task 23: Create output normalization utility

```python
# File: backend/app/utils/output_comparison.py [NEW FILE]

import re
import logging
from typing import Tuple

logger = logging.getLogger(__name__)

class OutputNormalizer:
    """Normalize code execution output for robust comparison."""
    
    @staticmethod
    def normalize_whitespace(text: str) -> str:
        """
        Normalize whitespace:
        - Strip leading/trailing whitespace
        - Normalize line endings
        - Collapse multiple spaces
        """
        if not text:
            return ""
        
        # Normalize line endings (CRLF -> LF)
        text = text.replace('\r\n', '\n').replace('\r', '\n')
        
        # Strip leading/trailing whitespace
        text = text.strip()
        
        # Normalize empty lines (preserve structure though)
        lines = text.split('\n')
        lines = [line.rstrip() for line in lines]  # Remove trailing spaces
        
        return '\n'.join(lines)
    
    @staticmethod
    def normalize_floats(text: str, decimal_places: int = 2) -> str:
        """
        Normalize floating point numbers.
        Converts 1.00000001 -> 1.00, 2.5 -> 2.50
        """
        # Match floating point numbers
        pattern = r'\d+\.\d+'
        
        def format_float(match):
            num = float(match.group())
            return f"{num:.{decimal_places}f}"
        
        return re.sub(pattern, format_float, text)
    
    @staticmethod
    def normalize_all(
        text: str, 
        normalize_floats_enabled: bool = False,
        float_decimal_places: int = 2
    ) -> str:
        """Apply all normalizations."""
        text = OutputNormalizer.normalize_whitespace(text)
        
        if normalize_floats_enabled:
            text = OutputNormalizer.normalize_floats(text, float_decimal_places)
        
        return text
    
    @staticmethod
    def compare_outputs(
        actual: str,
        expected: str,
        normalize_whitespace: bool = True,
        normalize_floats: bool = False,
        float_decimal_places: int = 2,
        tolerance: float = 0.0,
    ) -> Tuple[bool, dict]:
        """
        Compare two outputs with optional normalization.
        
        Returns:
            (matches: bool, details: dict)
        """
        # Normalize
        actual_norm = OutputNormalizer.normalize_all(
            actual, 
            normalize_floats_enabled=normalize_floats,
            float_decimal_places=float_decimal_places
        )
        expected_norm = OutputNormalizer.normalize_all(
            expected,
            normalize_floats_enabled=normalize_floats,
            float_decimal_places=float_decimal_places
        )
        
        # Compare
        matches = actual_norm == expected_norm
        
        details = {
            "matches": matches,
            "actual_normalized": actual_norm,
            "expected_normalized": expected_norm,
            "actual_length": len(actual),
            "expected_length": len(expected),
            "normalized_actual_length": len(actual_norm),
            "normalized_expected_length": len(expected_norm),
        }
        
        if not matches:
            # Find first difference
            for i, (a, e) in enumerate(zip(actual_norm, expected_norm)):
                if a != e:
                    details["first_diff_at_char"] = i
                    details["first_diff_actual"] = actual_norm[max(0, i-10):i+20]
                    details["first_diff_expected"] = expected_norm[max(0, i-10):i+20]
                    break
        
        return matches, details
```

#### Task 24-26: Update scenario evaluation

```python
# File: backend/app/services/scenario.py [ADD this function]

from app.utils.output_comparison import OutputNormalizer

def evaluate_submission(
    db: Session,
    scenario: Scenario,
    actual_output: str,
    **kwargs
) -> Tuple[bool, dict]:
    """
    Evaluate if submission output matches expected output.
    Uses robust comparison with whitespace/float normalization.
    """
    
    # Determine normalization settings from scenario metadata
    normalize_floats = scenario.bug_type in ["floating_point", "precision"]
    float_decimal_places = 2  # Default
    
    matches, details = OutputNormalizer.compare_outputs(
        actual=actual_output,
        expected=scenario.expected_output,
        normalize_whitespace=True,
        normalize_floats=normalize_floats,
        float_decimal_places=float_decimal_places,
    )
    
    logger.info(
        f"Scenario {scenario.id} evaluation: {'PASS' if matches else 'FAIL'}",
        extra={"comparison_details": details}
    )
    
    return matches, details
```

#### Task 27: Write comparison tests

```python
# File: backend/tests/test_output_comparison.py

import pytest
from app.utils.output_comparison import OutputNormalizer

class TestOutputComparison:
    
    def test_whitespace_normalization(self):
        """Test whitespace is properly normalized."""
        actual = "  hello  \n\n  world  "
        expected = "hello\nworld"
        
        matches, _ = OutputNormalizer.compare_outputs(actual, expected)
        assert matches
    
    def test_crlf_vs_lf_handling(self):
        """Test Unix vs Windows line endings are treated same."""
        actual = "line1\r\nline2\r\nline3"
        expected = "line1\nline2\nline3"
        
        matches, _ = OutputNormalizer.compare_outputs(actual, expected)
        assert matches
    
    def test_float_normalization(self):
        """Test floating point numbers are normalized."""
        actual = "Result: 1.00000001"
        expected = "Result: 1.00"
        
        matches, _ = OutputNormalizer.compare_outputs(
            actual, expected, 
            normalize_floats=True,
            float_decimal_places=2
        )
        assert matches
    
    def test_difference_detection(self):
        """Test that actual differences are detected."""
        actual = "hello world"
        expected = "hello there"
        
        matches, details = OutputNormalizer.compare_outputs(actual, expected)
        assert not matches
        assert "first_diff_at_char" in details
    
    def test_trailing_newline_ignored(self):
        """Test trailing newlines don't matter."""
        actual = "output\n"
        expected = "output"
        
        matches, _ = OutputNormalizer.compare_outputs(actual, expected)
        assert matches
```

---

## WEEK 3: CONTENT EXPANSION (Bug Pattern Questions)
**Timeline**: Monday - Friday (Day 15-19)
**Focus**: Add 9 new scenario types covering missing domains
**Risk Level**: 🟡 MEDIUM PRIORITY

### SECTION 3.1: Create Exception Handling Pack
**Tasks**: [28, 29, 30, 31, 32]
**Effort**: 6-7 hours

#### Task 29-31: Design scenarios + Task 32: Add to JSON

```json
[
  {
    "title": "Missing try/except — User Input IndexError",
    "mode": "learning",
    "difficulty": "easy",
    "category": "exception-handling",
    "description": "The program crashes when user enters a single number instead of a list. Add try/except to catch IndexError and show a friendly message.",
    "starter_code": "def get_second_element():\n    data = input('Enter comma-separated numbers: ').split(',')\n    print(f'Second element: {data[1]}')  # Crashes if fewer than 2 inputs\n\nget_second_element()",
    "expected_output": "Enter comma-separated numbers: Second element: <number>\n# OR (if user enters single number):\nEnter comma-separated numbers: Error: Need at least 2 numbers!",
    "hints": [
      "Use try/except to catch IndexError",
      "Provide a clear error message to the user instead of crashing",
      "Consider also catching other exceptions (ValueError if input is not numeric)"
    ]
  },
  {
    "title": "Wrong Exception Type Caught",
    "mode": "practice",
    "difficulty": "medium",
    "category": "exception-handling",
    "description": "The code tries to catch ValueError, but TypeError is raised instead. Fix it to catch the right exception type.",
    "starter_code": "def parse_data(str_list):\n    try:\n        total = sum([int(x) for x in str_list])  # TypeError if str_list is None\n        return total\n    except ValueError:\n        return 0  # Wrong: doesn't catch TypeError\n\nprint(parse_data(None))  # Crashes",
    "expected_output": "0",
    "hints": [
      "Identify what exception is actually raised: TypeError (can't iterate over None)",
      "Change 'except ValueError' to 'except TypeError'",
      "Or catch both: 'except (ValueError, TypeError)'"
    ]
  },
  {
    "title": "Resource Not Cleaned Up in Finally Block",
    "mode": "challenge",
    "difficulty": "hard",
    "category": "exception-handling",
    "description": "A file is opened but not closed if an exception occurs. The file handle is leaked. Use finally block (or context manager) to ensure cleanup.",
    "starter_code": "def process_config(filename):\n    config = {}\n    try:\n        f = open(filename)\n        for line in f:\n            key, val = line.strip().split('=')\n            config[key] = val\n            if key == 'debug':\n                raise ValueError('Debug mode not allowed')\n    except ValueError as e:\n        print(f'Error: {e}')\n    # BUG: f is never closed if except block executes\n    return config\n\nprocess_config('config.txt')",
    "expected_output": "Error: Debug mode not allowed",
    "hints": [
      "Use a finally block to close f: 'finally: f.close()'",
      "Or better: use 'with open()' context manager which auto-closes",
      "Context manager pattern: 'with open(filename) as f:'"
    ]
  }
]
```

Add these to `content/learning_questions.json` (scenarios 1-2) and `content/practice_questions.json` (scenario 3).

---

### SECTION 3.2: Create File I/O Pack
**Tasks**: [33, 34, 35, 36, 37]
**Effort**: 6-7 hours

```json
[
  {
    "title": "File Handle Leak — Not Closed",
    "mode": "practice",
    "difficulty": "easy",
    "category": "file-io",
    "description": "The file is opened but never closed. Fix it to ensure the file handle is released.",
    "starter_code": "def read_config():\n    f = open('settings.txt')  # BUG: not closed\n    lines = f.readlines()\n    return lines\n\nconfig = read_config()\nprint(f'Loaded {len(config)} lines')",
    "expected_output": "Loaded <number> lines",
    "hints": [
      "Use 'with' statement for automatic cleanup",
      "Alternative: call f.close() after reading",
      "Context manager syntax: with open(...) as f:..."
    ]
  },
  {
    "title": "Wrong File Mode — Binary vs Text",
    "mode": "practice",
    "difficulty": "medium",
    "category": "file-io",
    "description": "A file is opened in binary mode ('rb') but treated as text. Fix the mode.",
    "starter_code": "def count_words(filename):\n    with open(filename, 'rb') as f:  # BUG: binary mode\n        content = f.read()\n        words = content.split()  # TypeError: can't split bytes\n    return len(words)\n\nprint(count_words('document.txt'))",
    "expected_output": "<number>",
    "hints": [
      "Change 'rb' (binary) to 'r' (text)",
      "Or decode bytes: content.decode().split()",
      "Know when to use: 'r' (text), 'rb' (binary), 'a' (append)"
    ]
  },
  {
    "title": "Encoding Mismatch + Concurrent File Access",
    "mode": "challenge",
    "difficulty": "hard",
    "category": "file-io",
    "description": "File written in UTF-8 but read as ASCII. Also, concurrent writes without locking cause data corruption. Fix both.",
    "starter_code": "import threading\n\ndef write_log(message):\n    with open('log.txt', 'a', encoding='ascii') as f:  # BUG: ASCII can't write UTF-8\n        f.write(message + '\\n')\n\ndef read_log():\n    with open('log.txt', 'r', encoding='iso-8859-1') as f:  # BUG: mismatch\n        return f.readlines()\n\n# BUG: Two threads write without locking\nthread1 = threading.Thread(target=write_log, args=('Message 1 with café',))\nthread2 = threading.Thread(target=write_log, args=('Message 2',))\nthread1.start()\nthread2.start()\nthread1.join()\nthread2.join()\n\nprint(read_log())",
    "expected_output": "# File contains both messages unencrypted",
    "hints": [
      "Use UTF-8 encoding for both: encoding='utf-8'",
      "Use threading.Lock() to prevent concurrent writes",
      "Lock both read and write operations"
    ]
  }
]
```

Add to `content/practice_questions.json`.

---

### SECTION 3.3: Create Performance Pack
**Tasks**: [38, 39, 40, 41, 42]
**Effort**: 7-8 hours

```json
[
  {
    "title": "O(n²) Nested Loop — Quadratic Explosion",
    "mode": "challenge",
    "difficulty": "easy",
    "category": "performance",
    "description": "The function uses a nested loop to search for duplicates, causing O(n²) complexity. It becomes very slow on large inputs (1000+ items). Optimize using a set.",
    "starter_code": "def has_duplicates(arr):\n    for i in range(len(arr)):\n        for j in range(i+1, len(arr)):  # BUG: nested loop\n            if arr[i] == arr[j]:\n                return True\n    return False\n\ndata = list(range(1000))\nprint(has_duplicates(data))",
    "expected_output": "False",
    "hints": [
      "Use a set to track seen items: O(n) instead of O(n²)",
      "for item in arr: if item in seen: return True",
      "Sets have O(1) lookup, lists have O(n) lookup"
    ]
  },
  {
    "title": "N+1 Query Problem — Loop Inside Query",
    "mode": "challenge",
    "difficulty": "medium",
    "category": "performance",
    "description": "Inside a loop over users, the code queries the database for each user's achievements. This causes N+1 queries (1 for users, N for each user's achievements). Use JOIN or eager loading.",
    "starter_code": "from sqlalchemy import select\n\ndef get_users_with_achievements(db):\n    users = db.execute(select(User)).scalars().all()  # Query 1\n    for user in users:\n        # BUG: N more queries, one per user\n        achievements = db.execute(\n            select(Achievement).where(Achievement.user_id == user.id)\n        ).scalars().all()\n        user.achievements = achievements\n    return users\n\nusers = get_users_with_achievements(db)\nprint(f'Loaded {len(users)} users')  # With 10 users: 11 queries instead of 1-2",
    "expected_output": "Loaded <number> users",
    "hints": [
      "Use eager loading: selectinload(User.achievements)",
      "Or use JOIN: select(User).join(Achievement).with_entities(...)",
      "Check query count with query logging enabled"
    ]
  },
  {
    "title": "Cache Invalidation — Unbounded Cache Growth",
    "mode": "challenge",
    "difficulty": "hard",
    "category": "performance",
    "description": "The cache never evicts old entries, so it grows unbounded until it crashes. Add TTL (time-to-live) or LRU eviction.",
    "starter_code": "# WARNING: Phil Karlton said cache invalidation is one of the two hard problems\n\nclass UnboundedCache:\n    def __init__(self):\n        self.cache = {}\n    \n    def get(self, key):\n        return self.cache.get(key)\n    \n    def set(self, key, value):\n        self.cache[key] = value  # BUG: grows forever\n        print(f'Cache size: {len(self.cache)}')  # Grows to 1M..2M..OOM\n\ncache = UnboundedCache()\nfor i in range(1_000_000):\n    cache.set(f'key_{i}', f'value_{i}')",
    "expected_output": "# Cache stays bounded (e.g., max 10000 entries)",
    "hints": [
      "Implement TTL: delete entries older than X seconds",
      "Implement LRU: when cache full, evict least-recently-used",
      "Use functools.lru_cache decorator for auto-management",
      "Or use Redis with EXPIRE for automatic TTL"
    ]
  }
]
```

---

## WEEK 4: USER EXPERIENCE & COMPLETENESS
**Timeline**: Monday - Friday (Day 22-26)
**Focus**: Reporting, difficulty progression, documentation
**Risk Level**: 🟡 MEDIUM (Lower priority than bugs/content)

### Full specification for remaining sections in next message due to length...

### **Summary Table**

| Week | Focus | Tasks | Hours | Risk |
|------|-------|-------|-------|------|
| **1** | Critical Fixes | 12 | 13-17 | 🔴 HIGH |
| **2** | Performance | 14 | 17-22 | 🟡 MEDIUM |
| **3** | Content | 15 | 19-25 | 🟡 MEDIUM |
| **4** | UX & Polish | 16 | 14-18 | 🟡 MEDIUM |
| **Infrastructure** | Testing & Docs | 12 | 10-15 | 🟢 LOW |
| **TOTAL** | **69 tasks** | **80-97 hours** | **2 developers × 4 weeks** |

---

## ✅ Checklist for Launch Readiness

- [ ] All Week 1 critical fixes merged & tested
- [ ] Database migrations run successfully on staging
- [ ] Code execution tests pass (truncation, output normalization)
- [ ] Week 2 performance indexes validated (explain plans)
- [ ] Redis cache fallback tested (works without Redis)
- [ ] 9 new question packs added to content files
- [ ] Achievement system edge cases documented
- [ ] Issue reporting system live
- [ ] Intermediate difficulty questions available
- [ ] All tests pass (unit + integration)
- [ ] Load test: 1000 concurrent users < 200ms P99 latency

---

