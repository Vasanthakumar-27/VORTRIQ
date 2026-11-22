"""
Submission History Routes
"""

from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.database import get_db
from app.models.user import User
from app.schemas.submission import SubmissionListResponse, SubmissionRecord
from app.services import submission_service

router = APIRouter(prefix="/submissions", tags=["submissions"])


@router.get("/me", response_model=SubmissionListResponse)
def my_submissions(
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)],
    limit: int = Query(30, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    """
    Return the authenticated user's submission history, newest first.
    
    Scenario title and mode are fetched from the scenarios table (not denormalized),
    so they always reflect current scenario state.
    """
    enriched_subs, total = submission_service.get_user_submissions(
        db, current_user.id, limit=limit, offset=offset
    )
    
    # Convert enriched tuples to SubmissionRecord response objects
    submission_records = [
        SubmissionRecord(
            id=sub.id,
            scenario_id=sub.scenario_id,
            scenario_title=title,           # Fetched from scenarios table
            scenario_mode=mode,             # Fetched from scenarios table
            language=sub.language,
            passed=sub.passed,
            score=sub.score,
            execution_time=sub.execution_time,
            attempts_count=sub.attempts_count,
            hints_used=sub.hints_used,
            submitted_at=sub.submitted_at,
        )
        for sub, title, mode in enriched_subs
    ]
    
    return {"submissions": submission_records, "total": total}
