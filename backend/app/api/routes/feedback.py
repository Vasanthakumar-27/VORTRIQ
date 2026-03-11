"""
Feedback Routes — users submit feedback; admins review and respond.
"""

from datetime import datetime
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.database import get_db
from app.models.user import User
from app.models.project import Feedback, FeedbackStatus
from app.schemas.project import FeedbackCreate, FeedbackAdminUpdate, FeedbackOut


router = APIRouter(prefix="/feedback", tags=["Feedback"])


def _require_admin(current_user: User) -> User:
    if not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return current_user


# ── User endpoints ────────────────────────────────────────────────────────────

@router.post("", response_model=FeedbackOut, status_code=status.HTTP_201_CREATED)
def submit_feedback(
    body: FeedbackCreate,
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Submit feedback / bug report / feature request."""
    fb = Feedback(
        user_id=current_user.id,
        category=body.category,
        subject=body.subject,
        body=body.body,
        scenario_id=body.scenario_id,
        project_challenge_id=body.project_challenge_id,
    )
    db.add(fb)
    db.commit()
    db.refresh(fb)
    return fb


@router.get("/mine", response_model=List[FeedbackOut])
def my_feedback(
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Get all feedback the current user has submitted."""
    return (
        db.query(Feedback)
        .filter(Feedback.user_id == current_user.id)
        .order_by(Feedback.created_at.desc())
        .all()
    )


# ── Admin endpoints ───────────────────────────────────────────────────────────

@router.get("/admin/all", response_model=List[FeedbackOut])
def admin_list_feedback(
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)],
    fb_status: Optional[str] = None,
    category: Optional[str] = None,
):
    """[Admin] List all feedback, with optional status/category filters."""
    _require_admin(current_user)
    q = db.query(Feedback)
    if fb_status:
        q = q.filter(Feedback.status == fb_status)
    if category:
        q = q.filter(Feedback.category == category)
    return q.order_by(Feedback.created_at.desc()).all()


@router.patch("/admin/{feedback_id}", response_model=FeedbackOut)
def admin_update_feedback(
    feedback_id: int,
    body: FeedbackAdminUpdate,
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """[Admin] Update feedback status and/or add an admin note."""
    _require_admin(current_user)
    fb = db.query(Feedback).filter(Feedback.id == feedback_id).first()
    if not fb:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Feedback not found")

    if body.status is not None:
        fb.status = body.status
        if body.status == FeedbackStatus.resolved.value:
            fb.resolved_at = datetime.utcnow()
    if body.admin_note is not None:
        fb.admin_note = body.admin_note

    db.commit()
    db.refresh(fb)
    return fb
