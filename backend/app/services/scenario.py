"""
Scenario + UserProgress service layer.
"""

from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.scenario import Scenario, UserProgress, ScenarioMode
from app.services.code_executor import CodeExecutor


executor = CodeExecutor()


# ── Scenario queries ──────────────────────────────────────────────────────────

def get_scenarios_by_mode(db: Session, mode: ScenarioMode) -> List[Scenario]:
    return (
        db.query(Scenario)
        .filter(Scenario.mode == mode, Scenario.is_active.is_(True))
        .order_by(Scenario.order_index)
        .all()
    )


def get_scenario(db: Session, scenario_id: int) -> Optional[Scenario]:
    return (
        db.query(Scenario)
        .filter(Scenario.id == scenario_id, Scenario.is_active.is_(True))
        .first()
    )


# ── Submission / evaluation ───────────────────────────────────────────────────

def submit_solution(
    db: Session,
    user_id: int,
    scenario_id: int,
    submitted_code: str,
):
    """Run submitted_code, compare against expected_output, persist result."""
    scenario = get_scenario(db, scenario_id)
    if scenario is None:
        return None, "Scenario not found"

    # Execute the code
    result = executor.execute(submitted_code)
    actual = (result.get("output") or "").strip()
    expected = (scenario.expected_output or "").strip()
    passed = actual == expected

    # Find or create the progress row for this user+scenario pair
    progress = (
        db.query(UserProgress)
        .filter(UserProgress.user_id == user_id, UserProgress.scenario_id == scenario_id)
        .first()
    )

    if progress is None:
        progress = UserProgress(
            user_id=user_id,
            scenario_id=scenario_id,
            submitted_code=submitted_code,
            actual_output=actual,
            is_correct=passed,
            execution_time=result.get("execution_time", 0.0),
            attempts_count=1,
            solved_at=datetime.utcnow() if passed else None,
        )
        db.add(progress)
    else:
        progress.attempts_count += 1
        progress.submitted_code = submitted_code
        progress.actual_output = actual
        progress.execution_time = result.get("execution_time", 0.0)
        if passed and not progress.is_correct:
            progress.is_correct = True
            progress.solved_at = datetime.utcnow()
        progress.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(progress)

    return {
        "passed": passed,
        "actual_output": actual,
        "expected_output": expected,
        "execution_time": progress.execution_time,
        "attempts_count": progress.attempts_count,
        "explanation": scenario.explanation if passed else None,
    }, None


# ── User progress stats ───────────────────────────────────────────────────────

def get_user_stats(db: Session, user_id: int) -> dict:
    """Return aggregate progress statistics for a user."""
    rows = (
        db.query(UserProgress)
        .filter(UserProgress.user_id == user_id)
        .all()
    )

    total_attempts = len(rows)
    correct_rows = [r for r in rows if r.is_correct]
    correct_count = len(correct_rows)
    accuracy = round(correct_count / total_attempts * 100, 1) if total_attempts else 0.0
    solved_ids = [r.scenario_id for r in correct_rows]

    # Per-mode solved counts
    mode_stats = {}
    for mode in ScenarioMode:
        scenario_ids_in_mode = [
            s.id for s in db.query(Scenario).filter(Scenario.mode == mode).all()
        ]
        solved_in_mode = sum(1 for r in correct_rows if r.scenario_id in scenario_ids_in_mode)
        total_in_mode = len(scenario_ids_in_mode)
        mode_stats[mode.value] = {"solved": solved_in_mode, "total": total_in_mode}

    return {
        "total_attempts": total_attempts,
        "correct_count": correct_count,
        "accuracy_rate": accuracy,
        "scenarios_solved": solved_ids,
        "mode_stats": mode_stats,
    }
