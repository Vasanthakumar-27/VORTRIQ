"""
Submission History Routes
"""

from typing import Annotated
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.database import get_db
from app.models.user import User
from app.schemas.submission import SubmissionListResponse
from app.services import submission_service

router = APIRouter(prefix="/submissions", tags=["submissions"])


@router.get("/me", response_model=SubmissionListResponse)
def my_submissions(
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)],
    limit: int = Query(30, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    """Return the authenticated user's submission history, newest first."""
    subs, total = submission_service.get_user_submissions(db, current_user.id, limit=limit, offset=offset)
    return {"submissions": subs, "total": total}
