"""
Scenario & Progress API routes.
"""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from typing import Optional

from app.api.deps import get_current_active_user
from app.database import get_db
from app.models.user import User
from app.models.scenario import ScenarioMode
from app.schemas.scenario import (
    ScenarioDetail,
    ScenarioListResponse,
    ScenarioListItem,
    ScenarioSubmitRequest,
    ScenarioSubmitResponse,
    UserProgressResponse,
    LeaderboardResponse,
    CapabilityReportResponse,
)
from app.services import scenario as scenario_service
from app.logging_config import scenario_logger
from app.middleware.rate_limiter import limiter
from app.config import settings

router = APIRouter(prefix="/scenarios", tags=["scenarios"])
progress_router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("", response_model=ScenarioListResponse)
def list_scenarios(
    mode: Optional[ScenarioMode] = None,
    language: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Return all active scenarios, optionally filtered by mode and/or language.
    
    Query parameters:
    - mode: Filter by mode (learning, practice, challenge)
    - language: Filter by programming language (python, javascript, java, cpp)
    """
    from app.models.scenario import Scenario
    q = db.query(Scenario).filter(Scenario.is_active.is_(True))
    
    if mode:
        q = q.filter(Scenario.mode == mode)
    
    if language:
        q = q.filter(Scenario.language == language)
    
    scenarios = q.order_by(Scenario.order_index).all()
    return {"scenarios": scenarios, "total": len(scenarios)}


@router.get("/{scenario_id}", response_model=ScenarioDetail)
def get_scenario(
    scenario_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Return full scenario detail (including buggy_code, hint). Never leaks expected_output."""
    scenario = scenario_service.get_scenario(db, scenario_id)
    if not scenario:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")
    return scenario


@router.post("/{scenario_id}/submit", response_model=ScenarioSubmitResponse)
@limiter.limit(settings.RATE_LIMIT_EXECUTION)
def submit_scenario(
    scenario_id: int,
    body: ScenarioSubmitRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Execute submitted code and evaluate it against the expected output."""
    result, error = scenario_service.submit_solution(
        db, user_id=current_user.id, scenario_id=scenario_id,
        submitted_code=body.code, hints_used=body.hints_used,
        time_taken=body.time_taken, language=body.language,
    )
    if error:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=error)
    scenario_logger.info(
        "Scenario submission user_id=%s scenario_id=%s passed=%s",
        current_user.id, scenario_id, result.get("passed"),
    )
    return result


# ── Progress routes ───────────────────────────────────────────────────────────

@progress_router.get("/me")
def my_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Return the authenticated user's aggregate progress statistics."""
    return scenario_service.get_user_stats(db, current_user.id)


@progress_router.get("/practice-stats")
def practice_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Return detailed practice analytics: avg solve time, per-type success rates."""
    return scenario_service.get_practice_stats(db, current_user.id)


@progress_router.get("/leaderboard", response_model=LeaderboardResponse)
def leaderboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Return top users ranked by total score."""
    entries = scenario_service.get_leaderboard(db)
    return {"entries": entries}


@progress_router.get("/capability-report", response_model=CapabilityReportResponse)
def capability_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Return the authenticated user's capability analytics."""
    return scenario_service.get_capability_report(db, current_user.id)


@progress_router.get("/skill-stats")
def skill_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Return skill radar data for the authenticated user.

    Skills: debugging, algorithm_thinking, system_design, performance_optimization

    Each skill is scored 0–100 based on:
    - debugging:              pass rate across all scenarios
    - algorithm_thinking:     pass rate on advanced-difficulty scenarios
    - system_design:          project challenge participation + pass rate
    - performance_optimization: challenge-mode scenarios with score > 80
    """
    from app.models.scenario import UserProgress, Scenario, DifficultyLevel, ScenarioMode
    from app.models.project import ProjectSubmission
    from sqlalchemy import func

    # ── debugging: overall scenario pass rate ──────────────────────────────
    total_attempts = db.query(func.count(UserProgress.id)).filter(
        UserProgress.user_id == current_user.id
    ).scalar() or 0
    correct = db.query(func.count(UserProgress.id)).filter(
        UserProgress.user_id == current_user.id,
        UserProgress.is_correct == True,
    ).scalar() or 0
    debugging = round((correct / total_attempts * 100) if total_attempts else 0, 1)

    # ── algorithm_thinking: pass rate on advanced scenarios ────────────────
    adv_total = (
        db.query(func.count(UserProgress.id))
        .join(Scenario, Scenario.id == UserProgress.scenario_id)
        .filter(UserProgress.user_id == current_user.id, Scenario.difficulty == DifficultyLevel.advanced)
        .scalar() or 0
    )
    adv_correct = (
        db.query(func.count(UserProgress.id))
        .join(Scenario, Scenario.id == UserProgress.scenario_id)
        .filter(
            UserProgress.user_id == current_user.id,
            Scenario.difficulty == DifficultyLevel.advanced,
            UserProgress.is_correct == True,
        )
        .scalar() or 0
    )
    algorithm_thinking = round((adv_correct / adv_total * 100) if adv_total else 0, 1)

    # ── system_design: project challenge pass rate (capped without data → 0) ──
    proj_total = db.query(func.count(ProjectSubmission.id)).filter(
        ProjectSubmission.user_id == current_user.id
    ).scalar() or 0
    proj_correct = db.query(func.count(ProjectSubmission.id)).filter(
        ProjectSubmission.user_id == current_user.id,
        ProjectSubmission.is_correct == True,
    ).scalar() or 0
    system_design = round((proj_correct / proj_total * 100) if proj_total else 0, 1)

    # ── performance_optimization: challenge-mode avg score ────────────────
    challenge_scores = (
        db.query(UserProgress.score)
        .join(Scenario, Scenario.id == UserProgress.scenario_id)
        .filter(
            UserProgress.user_id == current_user.id,
            Scenario.mode == ScenarioMode.challenge,
            UserProgress.score.isnot(None),
        )
        .all()
    )
    if challenge_scores:
        avg_score = sum(r.score for r in challenge_scores) / len(challenge_scores)
        performance_optimization = round(min(avg_score, 100), 1)
    else:
        performance_optimization = 0.0

    return {
        "debugging": debugging,
        "algorithm_thinking": algorithm_thinking,
        "system_design": system_design,
        "performance_optimization": performance_optimization,
        "total_attempts": total_attempts,
        "project_attempts": proj_total,
    }
