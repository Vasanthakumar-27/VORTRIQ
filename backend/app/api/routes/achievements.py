"""
Achievement Routes
"""

from typing import Annotated
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user
from app.database import get_db
from app.models.user import User
from app.schemas.achievement import UserAchievementsResponse
from app.services import achievement_service

router = APIRouter(prefix="/achievements", tags=["achievements"])


@router.get("/me", response_model=UserAchievementsResponse)
def my_achievements(
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Return all achievements with earned status for the current user."""
    return achievement_service.get_all_achievements(db, current_user.id)
