"""
Submission Service — record and retrieve user submission history.
"""

from datetime import datetime
from typing import List
from sqlalchemy.orm import Session

from app.models.submission import UserSubmission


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
    """Persist a submission record. Keeps only first 800 chars of code to limit storage."""
    sub = UserSubmission(
        user_id=user_id,
        scenario_id=scenario_id,
        scenario_title=scenario_title,
        scenario_mode=scenario_mode,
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


def get_user_submissions(
    db: Session, user_id: int, limit: int = 30, offset: int = 0
) -> tuple[List[UserSubmission], int]:
    """Return (submissions, total_count) for a user, newest first."""
    q = (
        db.query(UserSubmission)
        .filter(UserSubmission.user_id == user_id)
        .order_by(UserSubmission.submitted_at.desc())
    )
    total = q.count()
    subs = q.offset(offset).limit(limit).all()
    return subs, total
