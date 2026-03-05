"""
Scenario & Progress API routes.
"""

from fastapi import APIRouter, Depends, HTTPException, status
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
)
from app.services import scenario as scenario_service

router = APIRouter(prefix="/scenarios", tags=["scenarios"])
progress_router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("", response_model=ScenarioListResponse)
def list_scenarios(
    mode: Optional[ScenarioMode] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Return all active scenarios, optionally filtered by mode."""
    if mode:
        scenarios = scenario_service.get_scenarios_by_mode(db, mode)
    else:
        from app.models.scenario import Scenario
        scenarios = (
            db.query(Scenario)
            .filter(Scenario.is_active.is_(True))
            .order_by(Scenario.order_index)
            .all()
        )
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
def submit_scenario(
    scenario_id: int,
    body: ScenarioSubmitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Execute submitted code and evaluate it against the expected output."""
    result, error = scenario_service.submit_solution(
        db, user_id=current_user.id, scenario_id=scenario_id, submitted_code=body.code
    )
    if error:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=error)
    return result


# ── Progress routes ───────────────────────────────────────────────────────────

@progress_router.get("/me")
def my_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Return the authenticated user's aggregate progress statistics."""
    return scenario_service.get_user_stats(db, current_user.id)
