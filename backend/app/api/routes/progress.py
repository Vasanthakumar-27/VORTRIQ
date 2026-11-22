"""
Enhanced Progress Tracking Routes — comprehensive analytics endpoints
"""

from typing import Annotated, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.services.progress_tracking import ProgressTrackingService


router = APIRouter(prefix="/progress", tags=["progress-advanced"])


@router.get("/overview")
def get_overview(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Get user's progress overview for dashboard."""
    overview = ProgressTrackingService.get_user_overview(db, user.id)
    return overview


@router.get("/by-difficulty")
def progress_by_difficulty(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Get progress broken down by difficulty level."""
    progress = ProgressTrackingService.get_progress_by_difficulty(db, user.id)
    return {
        "by_difficulty": progress,
        "summary": {
            "total_attempts": sum(p["total_attempts"] for p in progress.values()),
            "total_solved": sum(p["solved"] for p in progress.values()),
        }
    }


@router.get("/by-mode")
def progress_by_mode(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Get progress broken down by scenario mode (learning, practice, challenge)."""
    progress = ProgressTrackingService.get_progress_by_mode(db, user.id)
    return {
        "by_mode": progress,
        "summary": {
            "total_attempts": sum(p["total_attempts"] for p in progress.values()),
            "total_solved": sum(p["solved"] for p in progress.values()),
        }
    }


@router.get("/scenario/{scenario_id}")
def scenario_progress(
    scenario_id: int,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Get detailed progress on a specific scenario."""
    progress = ProgressTrackingService.get_scenario_progress(db, user.id, scenario_id)
    if not progress:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No progress record for this scenario",
        )
    return progress


@router.get("/learning-path/{path_id}")
def learning_path_progress(
    path_id: int,
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Get user's progress in a specific learning path."""
    progress = ProgressTrackingService.get_learning_path_progress(db, user.id, path_id)
    if not progress:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Not enrolled in this learning path or path not found",
        )
    return progress


@router.get("/recent-activity")
def recent_activity(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    days: int = Query(7, ge=1, le=90),
):
    """Get user's activity in the last N days."""
    activities = ProgressTrackingService.get_recent_activity(db, user.id, days)
    return {
        "days": days,
        "activity_count": len(activities),
        "activities": activities,
    }


@router.get("/heatmap")
def activity_heatmap(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    days: int = Query(30, ge=7, le=365),
):
    """Get activity heatmap (submissions per day)."""
    heatmap = ProgressTrackingService.get_activity_heatmap(db, user.id, days)
    return {
        "days": days,
        "heatmap": heatmap,
        "total_days_active": len(heatmap),
    }


@router.get("/difficulty-progression")
def difficulty_progression(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Track performance changes as difficulty increases."""
    progression = ProgressTrackingService.compare_difficulty_progression(db, user.id)
    return progression


@router.get("/time-stats")
def time_statistics(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Get execution time statistics."""
    stats = ProgressTrackingService.get_time_stats(db, user.id)
    return stats


@router.get("/export-csv")
def export_progress(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """Export progress history as CSV."""
    csv_data = ProgressTrackingService.export_progress_csv(db, user.id)
    return StreamingResponse(
        iter([csv_data]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=progress_{user.username}.csv"
        },
    )


@router.get("/dashboard")
def comprehensive_dashboard(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    """
    Get comprehensive dashboard data combining all progress analytics.
    Useful for dashboard/profile pages.
    """
    overview = ProgressTrackingService.get_user_overview(db, user.id)
    by_difficulty = ProgressTrackingService.get_progress_by_difficulty(db, user.id)
    by_mode = ProgressTrackingService.get_progress_by_mode(db, user.id)
    recent = ProgressTrackingService.get_recent_activity(db, user.id, 7)
    time_stats = ProgressTrackingService.get_time_stats(db, user.id)
    heatmap = ProgressTrackingService.get_activity_heatmap(db, user.id, 30)
    difficulty_progression = ProgressTrackingService.compare_difficulty_progression(db, user.id)
    
    return {
        "overview": overview,
        "by_difficulty": by_difficulty,
        "by_mode": by_mode,
        "time_stats": time_stats,
        "difficulty_progression": difficulty_progression,
        "recent_activity": {
            "last_7_days": recent,
            "activity_count": len(recent),
        },
        "heatmap": {
            "last_30_days": heatmap,
            "active_days": len(heatmap),
        },
    }
