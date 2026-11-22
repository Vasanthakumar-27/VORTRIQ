"""
Submission Service — record and retrieve user submission history.

After 20260408_001 migration, scenario_title and scenario_mode are no longer
stored denormalized. Instead, we fetch current scenario details on-demand
from the scenarios table to avoid stale data when scenarios are updated.
"""

from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.submission import UserSubmission
from app.models.scenario import Scenario


def record_submission(
    db: Session,
    *,
    user_id: int,
    scenario_id: int | None,
    scenario_title: str | None,
    scenario_mode: str | None,
    language: str,
    code: str,
    passed: bool,
    score: float | None,
    execution_time: float,
    attempts_count: int,
    hints_used: int,
) -> UserSubmission:
    """
    Persist a submission record. Keeps only first 800 chars of code to limit storage.
    
    NOTE: scenario_title and scenario_mode are NOT stored anymore (as of 20260408_001).
    They are fetched on-demand from the scenarios table to avoid stale data.
    These parameters are kept for backward compatibility with callers but are ignored.
    """
    sub = UserSubmission(
        user_id=user_id,
        scenario_id=scenario_id,
        # scenario_title and scenario_mode are no longer stored here
        # They are fetched on-demand when returning submission history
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


def _enrich_submission_with_scenario_data(
    submission: UserSubmission, db: Session
) -> tuple[UserSubmission, Optional[str], Optional[str]]:
    """
    Fetch current scenario details (title, mode) for a submission.
    
    Returns:
        (submission, scenario_title, scenario_mode)
    
    If scenario_id is None or scenario not found, returns (submission, None, None).
    """
    if not submission.scenario_id:
        return submission, None, None
    
    scenario = db.query(Scenario).filter(Scenario.id == submission.scenario_id).first()
    if scenario:
        return submission, scenario.title, scenario.mode.value
    
    return submission, None, None


def get_user_submissions(
    db: Session, user_id: int, limit: int = 30, offset: int = 0
) -> tuple[List[tuple[UserSubmission, Optional[str], Optional[str]]], int]:
    """
    Return (submissions_with_scenario_data, total_count) for a user, newest first.
    
    Each submission is enriched with current scenario title and mode fetched
    from the scenarios table, avoiding stale denormalized data.
    
    Returns:
        (
            [
                (UserSubmission, scenario_title: str|None, scenario_mode: str|None),
                ...
            ],
            total_count: int
        )
    """
    q = (
        db.query(UserSubmission)
        .filter(UserSubmission.user_id == user_id)
        .order_by(UserSubmission.submitted_at.desc())
    )
    total = q.count()
    subs = q.offset(offset).limit(limit).all()
    
    # Enrich each submission with current scenario data
    enriched = [
        _enrich_submission_with_scenario_data(sub, db)
        for sub in subs
    ]
    
    return enriched, total
