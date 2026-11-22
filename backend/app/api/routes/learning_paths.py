"""
Learning Path Routes — API endpoints for learning paths
"""

from typing import Annotated, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user, get_current_active_user
from app.models.user import User
from app.models.learning_path import LearningPath
from app.schemas.learning_path import (
    LearningPathCreate,
    LearningPathUpdate,
    LearningPathDetail,
    LearningPathCard,
    LearningPathListResponse,
    UserLearningPathsResponse,
    EnrollRequest,
    UserLearningPathProgress,
)
from app.services.learning_path import LearningPathService


router = APIRouter(prefix="/learning-paths", tags=["learning-paths"])


def require_admin(current_user: Annotated[User, Depends(get_current_active_user)]) -> User:
    """Dependency to require admin access."""
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user


# ── Admin: Create/Update/Delete ───────────────────────────────────────────
@router.post("", response_model=LearningPathDetail, status_code=status.HTTP_201_CREATED)
def create_learning_path(
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
    path_data: LearningPathCreate,
):
    """Create a new learning path (admin only)."""
    path = LearningPathService.create_path(db, path_data)
    return path


@router.put("/{path_id}", response_model=LearningPathDetail)
def update_learning_path(
    path_id: int,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
    update_data: LearningPathUpdate,
):
    """Update a learning path (admin only)."""
    path = LearningPathService.update_path(db, path_id, update_data)
    if not path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Learning path {path_id} not found",
        )
    return path


@router.delete("/{path_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_learning_path(
    path_id: int,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
):
    """Delete (deactivate) a learning path (admin only)."""
    success = LearningPathService.delete_path(db, path_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Learning path {path_id} not found",
        )


# ── Public: List & Get ────────────────────────────────────────────────────
@router.get("", response_model=LearningPathListResponse)
def list_learning_paths(
    db: Annotated[Session, Depends(get_db)],
    difficulty: Optional[str] = Query(None),
):
    """List all active learning paths."""
    paths = LearningPathService.list_active_paths(db, difficulty)
    cards = [
        LearningPathCard(
            id=p.id,
            title=p.title,
            description=p.description,
            difficulty=p.difficulty,
            icon_url=p.icon_url,
            color=p.color,
            estimated_hours=p.estimated_hours,
            scenario_count=len(p.scenarios),
        )
        for p in paths
    ]
    return LearningPathListResponse(paths=cards, total=len(cards))


@router.get("/{path_id}", response_model=LearningPathDetail)
def get_learning_path(
    path_id: int,
    db: Annotated[Session, Depends(get_db)],
):
    """Get full details of a learning path including scenarios."""
    path = LearningPathService.get_path_by_id(db, path_id)
    if not path or not path.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Learning path {path_id} not found",
        )
    return path


# ── User: Enrollment & Progress ───────────────────────────────────────────
@router.post("/enroll", status_code=status.HTTP_200_OK)
def enroll_in_path(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    request: EnrollRequest,
):
    """Enroll the current user in a learning path."""
    path = LearningPathService.get_path_by_id(db, request.learning_path_id)
    if not path or not path.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Learning path {request.learning_path_id} not found",
        )
    
    success = LearningPathService.enroll_user(db, user.id, request.learning_path_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to enroll in learning path",
        )
    
    return {"status": "enrolled", "path_id": request.learning_path_id}


@router.get("/user/enrolled", response_model=UserLearningPathsResponse)
def get_user_learning_paths(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Get user's enrolled learning paths and progress."""
    enrolled_paths = LearningPathService.get_user_enrolled_paths(db, user.id)
    
    active = [p for p in enrolled_paths if p.progress_percent < 100]
    completed = [p for p in enrolled_paths if p.progress_percent >= 100]
    
    # Available paths = all active paths minus enrolled
    enrolled_ids = {p.path_id for p in enrolled_paths}
    available_paths = LearningPathService.list_active_paths(db)
    available = [
        LearningPathCard(
            id=p.id,
            title=p.title,
            description=p.description,
            difficulty=p.difficulty,
            icon_url=p.icon_url,
            color=p.color,
            estimated_hours=p.estimated_hours,
            scenario_count=len(p.scenarios),
        )
        for p in available_paths
        if p.id not in enrolled_ids
    ]
    
    return UserLearningPathsResponse(
        active=active,
        completed=completed,
        available=available,
    )


@router.put("/{path_id}/progress", status_code=status.HTTP_200_OK)
def update_path_progress(
    path_id: int,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    progress_percent: int = Query(..., ge=0, le=100),
):
    """Update user's progress in a learning path."""
    success = LearningPathService.update_path_progress(
        db, user.id, path_id, progress_percent
    )
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User not enrolled in path {path_id}",
        )
    
    return {"status": "updated", "path_id": path_id, "progress_percent": progress_percent}
