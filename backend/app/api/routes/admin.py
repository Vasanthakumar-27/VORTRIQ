"""
Admin Routes — scenario CRUD and user management.
Requires is_admin=True on the authenticated user.
"""

from datetime import datetime, timedelta
from typing import Annotated, List, Optional, Any, Dict
from fastapi import APIRouter, Depends, HTTPException, status, Body, UploadFile, File
from pydantic import BaseModel
from sqlalchemy import func, Integer, cast
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.database import get_db
from app.models.user import User
from app.models.scenario import Scenario, UserProgress
from app.models.project import ProjectChallenge, ProjectSubmission
from app.schemas.scenario import ScenarioCreate, ScenarioUpdate, ScenarioAdminDetail
from app.schemas.project import ProjectChallengeCreate, ProjectChallengeUpdate, ProjectChallengeDetail
from app.services.scenario import invalidate_scenario_cache
from app.services.scenario_import import import_scenarios_from_json


# ── Response schemas (inline to avoid extra file) ─────────────────────────────

class AdminUserOut(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool
    is_admin: bool
    created_at: Optional[datetime]
    total_xp: int
    current_streak: int

    class Config:
        from_attributes = True


class MostSolvedItem(BaseModel):
    title: str
    count: int


class HardestItem(BaseModel):
    title: str
    pass_rate: float


class AdminAnalytics(BaseModel):
    total_users: int
    active_users: int
    most_solved: List[MostSolvedItem]
    hardest: List[HardestItem]
    language_distribution: Dict[str, int]


class ImportResult(BaseModel):
    imported: int
    errors: List[str]


class ScenarioImportResult(BaseModel):
    """Result of importing scenarios from JSON."""
    added: int
    updated: int
    skipped: int
    errors: List[str]


class LanguagesPayload(BaseModel):
    languages_enabled: Optional[str] = None  # JSON string e.g. '["python","java"]'

router = APIRouter(prefix="/admin", tags=["admin"])


def require_admin(current_user: Annotated[User, Depends(get_current_active_user)]) -> User:
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user


# ── Scenario CRUD ─────────────────────────────────────────────────────────────

@router.get("/scenarios", response_model=list[ScenarioAdminDetail])
def admin_list_scenarios(
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
    mode: Optional[str] = None,
):
    """List all scenarios (including inactive) for admin management."""
    q = db.query(Scenario)
    if mode:
        q = q.filter(Scenario.mode == mode)
    return q.order_by(Scenario.mode, Scenario.order_index).all()


@router.get("/scenarios/{scenario_id}", response_model=ScenarioAdminDetail)
def admin_get_scenario(
    scenario_id: int,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Get a single scenario by id (admin, includes expected_output)."""
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")
    return scenario


@router.post("/scenarios", response_model=ScenarioAdminDetail, status_code=status.HTTP_201_CREATED)
def admin_create_scenario(
    body: ScenarioCreate,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Create a new scenario."""
    scenario = Scenario(**body.model_dump())
    db.add(scenario)
    db.commit()
    db.refresh(scenario)
    invalidate_scenario_cache()
    return scenario


@router.put("/scenarios/{scenario_id}", response_model=ScenarioAdminDetail)
def admin_update_scenario(
    scenario_id: int,
    body: ScenarioUpdate,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Update an existing scenario."""
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(scenario, field, value)
    db.commit()
    db.refresh(scenario)
    invalidate_scenario_cache()
    return scenario


@router.delete("/scenarios/{scenario_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_scenario(
    scenario_id: int,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Soft-delete a scenario (sets is_active=False)."""
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")
    scenario.is_active = False
    db.commit()
    invalidate_scenario_cache()


@router.post("/import-scenarios", response_model=ScenarioImportResult)
async def admin_import_scenarios_upload(
    file: UploadFile = File(...),
    admin: Annotated[User, Depends(require_admin)] = None,
    db: Annotated[Session, Depends(get_db)] = None,
):
    """
    Upload and import scenarios from a JSON file.
    
    File should be JSON array of scenario objects with format:
    [
      {
        "title": "Fix divide by zero",
        "description": "Debug this function",
        "buggy_code": "def f(): return 1/0",
        "expected_output": "Should not crash",
        "hint": "Check for zero",
        "explanation": "Validate input",
        "bug_type": "ZeroDivisionError",
        "mode": "learning",        // learning | practice | challenge
        "difficulty": "beginner",  // beginner | intermediate | advanced
        "language": "python",      // python | javascript | java | cpp
        "order_index": 1,
        "scenario_type": "debugging",
        "time_limit": null
      }
    ]
    
    Returns:
    - added: Number of new scenarios created
    - updated: Number of existing scenarios updated
    - skipped: Number of scenarios skipped due to errors
    - errors: List of error messages
    """
    try:
        # Read file content
        contents = await file.read()
        json_str = contents.decode('utf-8')
        
        # Import scenarios using the service
        added, updated, skipped, errors = import_scenarios_from_json(json_str, db)
        
        return ScenarioImportResult(
            added=added,
            updated=updated,
            skipped=skipped,
            errors=errors,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid import data: {str(e)}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Import failed: {str(e)}"
        )


@router.post("/users/{user_id}/toggle-admin", response_model=dict)
def admin_toggle_admin(
    user_id: int,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Toggle admin status for a user."""
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if target.id == admin.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot modify your own admin status")
    target.is_admin = not target.is_admin
    db.commit()
    return {"user_id": target.id, "is_admin": target.is_admin}


# ── User management ───────────────────────────────────────────────────────────

@router.get("/users", response_model=List[AdminUserOut])
def admin_list_users(
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """List all users with key stats."""
    return db.query(User).order_by(User.created_at.desc()).all()


@router.post("/users/{user_id}/ban", response_model=dict)
def admin_ban_user(
    user_id: int,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Toggle ban status (is_active) for a user."""
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if target.id == admin.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot ban yourself")
    target.is_active = not target.is_active
    db.commit()
    return {"user_id": target.id, "is_active": target.is_active}


@router.post("/users/{user_id}/reset-attempts", response_model=dict)
def admin_reset_attempts(
    user_id: int,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Delete all submission attempts for a user."""
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    deleted = db.query(UserProgress).filter(UserProgress.user_id == user_id).delete()
    # Reset gamification counters too
    target.total_xp = 0
    target.current_streak = 0
    target.longest_streak = 0
    target.last_active_date = None
    db.commit()
    return {"user_id": user_id, "deleted_attempts": deleted}


# ── Analytics ─────────────────────────────────────────────────────────────────

@router.get("/analytics", response_model=AdminAnalytics)
def admin_analytics(
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Return platform-wide analytics."""
    total_users = db.query(func.count(User.id)).scalar() or 0

    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    active_users = (
        db.query(func.count(User.id))
        .filter(User.last_active_date >= thirty_days_ago)
        .scalar()
        or 0
    )

    # Most solved: top 10 scenarios by correct submission count
    most_solved_rows = (
        db.query(Scenario.title, func.count(UserProgress.id).label("cnt"))
        .join(UserProgress, UserProgress.scenario_id == Scenario.id)
        .filter(UserProgress.is_correct == True)
        .group_by(Scenario.id)
        .order_by(func.count(UserProgress.id).desc())
        .limit(10)
        .all()
    )
    most_solved = [MostSolvedItem(title=r.title, count=r.cnt) for r in most_solved_rows]

    # Hardest: scenarios with lowest pass rate (min 1 attempt)
    correct_expr = func.sum(cast(UserProgress.is_correct, Integer)) * 1.0 / func.count(UserProgress.id)
    hardest_rows = (
        db.query(
            Scenario.title,
            correct_expr.label("rate"),
        )
        .join(UserProgress, UserProgress.scenario_id == Scenario.id)
        .group_by(Scenario.id)
        .having(func.count(UserProgress.id) >= 1)
        .order_by(correct_expr)
        .limit(10)
        .all()
    )
    hardest = [HardestItem(title=r.title, pass_rate=round(float(r.rate or 0), 4)) for r in hardest_rows]

    # Language distribution: count scenarios per primary language
    lang_rows = (
        db.query(Scenario.language, func.count(Scenario.id).label("cnt"))
        .group_by(Scenario.language)
        .all()
    )
    language_distribution: Dict[str, int] = {
        (r.language or "python"): r.cnt for r in lang_rows
    }

    return AdminAnalytics(
        total_users=total_users,
        active_users=active_users,
        most_solved=most_solved,
        hardest=hardest,
        language_distribution=language_distribution,
    )


# ── Dataset import ────────────────────────────────────────────────────────────

_DIFFICULTY_MAP = {"easy": "beginner", "medium": "intermediate", "hard": "advanced"}
_LANGS_ALL = '["python","javascript","java","cpp"]'
_CONTENT_DIR = (
    __import__("pathlib").Path(__file__).resolve().parents[4] / "content"
)


@router.post("/import-content", response_model=ImportResult)
def admin_import_content_files(
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """
    Import problems from the /content/*.json files on the server.
    Accepts both the seed-style schema and the content-file schema
    (starter_code, hints[], easy/medium/hard difficulty, category as bug_type).
    Skips titles that already exist. Enables all 4 languages on every imported scenario.
    """
    import json as _json

    FILES = [
        _CONTENT_DIR / "learning_questions.json",
        _CONTENT_DIR / "practice_questions.json",
        _CONTENT_DIR / "challenge_questions.json",
    ]

    imported = 0
    skipped = 0
    errors: List[str] = []

    for file_path in FILES:
        if not file_path.exists():
            errors.append(f"File not found: {file_path.name}")
            continue
        try:
            raw_list = _json.loads(file_path.read_text(encoding="utf-8-sig"))
        except Exception as exc:
            errors.append(f"Failed to read {file_path.name}: {exc}")
            continue

        for idx, raw in enumerate(raw_list):
            try:
                title = str(raw.get("title") or "").strip()
                if not title:
                    errors.append(f"{file_path.name}[{idx}] missing title — skipped")
                    continue

                # Skip duplicates
                if db.query(Scenario).filter(Scenario.title == title).first():
                    skipped += 1
                    continue

                # Difficulty mapping
                raw_diff = str(raw.get("difficulty") or "beginner").lower()
                difficulty = _DIFFICULTY_MAP.get(raw_diff, raw_diff)
                if difficulty not in ("beginner", "intermediate", "advanced"):
                    difficulty = "beginner"

                # Mode
                mode = str(raw.get("mode") or "practice").lower()
                if mode not in ("learning", "practice", "challenge"):
                    mode = "practice"

                # hint: array → newline-joined string
                hints_raw = raw.get("hints") or raw.get("hint") or []
                if isinstance(hints_raw, list):
                    hint = "\n".join(str(h) for h in hints_raw) or None
                else:
                    hint = str(hints_raw).strip() or None

                bug_type = str(raw.get("bug_type") or raw.get("category") or "logic").strip()
                buggy_code = str(raw.get("buggy_code") or raw.get("starter_code") or "").strip()
                expected_output = str(raw.get("expected_output") or "").strip()
                description = str(raw.get("description") or "").strip()
                language = str(raw.get("language") or "python").lower()

                scenario = Scenario(
                    title=title,
                    description=description,
                    buggy_code=buggy_code,
                    expected_output=expected_output,
                    hint=hint,
                    explanation=raw.get("explanation") or None,
                    bug_type=bug_type,
                    scenario_type=str(raw.get("scenario_type") or "debugging"),
                    mode=mode,
                    difficulty=difficulty,
                    order_index=int(raw.get("order_index") or 0),
                    language=language,
                    languages_enabled=_LANGS_ALL,
                    test_cases=raw.get("test_cases") or None,
                )
                db.add(scenario)
                db.flush()
                imported += 1
            except Exception as exc:
                db.rollback()
                errors.append(f"{file_path.name}[{idx}] {exc}")

    if imported:
        db.commit()
        invalidate_scenario_cache()

    summary = [f"Skipped {skipped} duplicates"] if skipped else []
    return ImportResult(imported=imported, errors=summary + errors)


@router.post("/set-all-languages", response_model=dict)
def admin_set_all_languages(
    body: LanguagesPayload,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Set languages_enabled on ALL scenarios at once."""
    count = db.query(Scenario).update({"languages_enabled": body.languages_enabled})
    db.commit()
    invalidate_scenario_cache()
    return {"updated": count, "languages_enabled": body.languages_enabled}


@router.post("/import", response_model=ImportResult, status_code=status.HTTP_201_CREATED)
def admin_import_problems(
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
    body: Dict[str, Any] = Body(...),
):
    """
    Bulk-import problems from a JSON payload.

    Expected body: { "problems": [ { <ScenarioCreate fields> }, ... ] }
    """
    problems = body.get("problems")
    if not isinstance(problems, list):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Body must contain a 'problems' list",
        )

    imported = 0
    errors: List[str] = []

    for idx, raw in enumerate(problems):
        try:
            data = ScenarioCreate(**raw)
            scenario = Scenario(**data.model_dump())
            db.add(scenario)
            db.flush()  # catch constraint errors early
            imported += 1
        except Exception as exc:
            db.rollback()
            errors.append(f"[{idx}] {str(exc)}")

    if imported:
        db.commit()
        invalidate_scenario_cache()

    return ImportResult(imported=imported, errors=errors)


# ── Per-scenario language config ──────────────────────────────────────────────

@router.put("/scenarios/{scenario_id}/languages", response_model=ScenarioAdminDetail)
def admin_set_scenario_languages(
    scenario_id: int,
    body: LanguagesPayload,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Set which languages are enabled for a specific scenario."""
    scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")
    scenario.languages_enabled = body.languages_enabled
    db.commit()
    db.refresh(scenario)
    invalidate_scenario_cache()
    return scenario


# ── Project Challenge admin CRUD ──────────────────────────────────────────────

@router.get("/projects", response_model=List[ProjectChallengeDetail])
def admin_list_projects(
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """List all project challenges (including inactive)."""
    return db.query(ProjectChallenge).order_by(ProjectChallenge.order_index).all()


@router.post("/projects", response_model=ProjectChallengeDetail, status_code=status.HTTP_201_CREATED)
def admin_create_project(
    body: ProjectChallengeCreate,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Create a new project challenge."""
    challenge = ProjectChallenge(**body.model_dump())
    db.add(challenge)
    db.commit()
    db.refresh(challenge)
    return challenge


@router.put("/projects/{challenge_id}", response_model=ProjectChallengeDetail)
def admin_update_project(
    challenge_id: int,
    body: ProjectChallengeUpdate,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Update a project challenge."""
    challenge = db.query(ProjectChallenge).filter(ProjectChallenge.id == challenge_id).first()
    if not challenge:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found")
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(challenge, field, value)
    db.commit()
    db.refresh(challenge)
    return challenge


@router.delete("/projects/{challenge_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_project(
    challenge_id: int,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Soft-delete a project challenge."""
    challenge = db.query(ProjectChallenge).filter(ProjectChallenge.id == challenge_id).first()
    if not challenge:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found")
    challenge.is_active = False
    db.commit()
