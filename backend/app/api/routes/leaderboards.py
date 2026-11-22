"""
API Routes for Enhanced Leaderboard System
Provides endpoints for multi-dimensional rankings
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.api.deps import get_db
from app.services.leaderboard import LeaderboardService

router = APIRouter(prefix="/api/v1/leaderboards", tags=["leaderboards"])


@router.get("/global")
def get_global_leaderboard(
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    """
    Get global leaderboard ranked by total XP and scenarios solved.
    
    Query Parameters:
    - limit: Number of results to return (1-500, default 100)
    - offset: Number of results to skip for pagination
    """
    result = LeaderboardService.get_global_leaderboard(db, limit=limit, offset=offset)
    return {
        "status": "success",
        "count": len(result),
        "data": result,
    }


@router.get("/difficulty/{difficulty}")
def get_difficulty_leaderboard(
    difficulty: str,
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """
    Get leaderboard for specific difficulty level.
    Ranked by success rate and average score.
    
    Path Parameters:
    - difficulty: One of 'beginner', 'intermediate', 'advanced'
    
    Query Parameters:
    - limit: Number of results to return (1-500, default 50)
    """
    valid_difficulties = ["beginner", "intermediate", "advanced"]
    if difficulty not in valid_difficulties:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid difficulty. Must be one of: {', '.join(valid_difficulties)}"
        )
    
    result = LeaderboardService.get_difficulty_leaderboard(db, difficulty=difficulty, limit=limit)
    return {
        "status": "success",
        "difficulty": difficulty,
        "count": len(result),
        "data": result,
    }


@router.get("/weekly")
def get_weekly_leaderboard(
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """
    Get leaderboard for last 7 days of activity.
    Ranked by XP gained this week.
    
    Query Parameters:
    - limit: Number of results (1-500, default 50)
    """
    result = LeaderboardService.get_weekly_leaderboard(db, limit=limit)
    return {
        "status": "success",
        "period": "last_7_days",
        "count": len(result),
        "data": result,
    }


@router.get("/monthly")
def get_monthly_leaderboard(
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """
    Get leaderboard for last 30 days of activity.
    Ranked by XP gained this month.
    
    Query Parameters:
    - limit: Number of results (1-500, default 50)
    """
    result = LeaderboardService.get_monthly_leaderboard(db, limit=limit)
    return {
        "status": "success",
        "period": "last_30_days",
        "count": len(result),
        "data": result,
    }


@router.get("/speed")
def get_speed_leaderboard(
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """
    Get leaderboard ranked by execution speed.
    Only includes users with 5+ correct solutions.
    Ranked by average solve time (fastest first).
    
    Query Parameters:
    - limit: Number of results (1-500, default 50)
    """
    result = LeaderboardService.get_speed_leaderboard(db, limit=limit)
    return {
        "status": "success",
        "category": "speed",
        "count": len(result),
        "data": result,
    }


@router.get("/streaks")
def get_streak_leaderboard(
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """
    Get leaderboard ranked by current streak.
    Shows users with active solve streaks.
    
    Query Parameters:
    - limit: Number of results (1-500, default 50)
    """
    result = LeaderboardService.get_streak_leaderboard(db, limit=limit)
    return {
        "status": "success",
        "category": "streaks",
        "count": len(result),
        "data": result,
    }


@router.get("/achievements")
def get_achievement_leaderboard(
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """
    Get leaderboard ranked by number of achievements earned.
    
    Query Parameters:
    - limit: Number of results (1-500, default 50)
    """
    result = LeaderboardService.get_achievement_leaderboard(db, limit=limit)
    return {
        "status": "success",
        "category": "achievements",
        "count": len(result),
        "data": result,
    }


@router.get("/rank/{user_id}")
def get_user_rank(
    user_id: int,
    category: str = Query("global", description="Category: global, weekly, monthly"),
    db: Session = Depends(get_db),
):
    """
    Get a specific user's rank and position.
    
    Path Parameters:
    - user_id: The user's ID
    
    Query Parameters:
    - category: Rank category (global, weekly, monthly)
    """
    result = LeaderboardService.get_user_rank(db, user_id, category=category)
    
    if not result:
        raise HTTPException(
            status_code=404,
            detail=f"User {user_id} not found in {category} leaderboard"
        )
    
    return {
        "status": "success",
        "data": result,
    }


@router.get("/summary/{user_id}")
def get_leaderboard_summary(
    user_id: int,
    db: Session = Depends(get_db),
):
    """
    Get summary of user's positions across all leaderboard categories.
    
    Path Parameters:
    - user_id: The user's ID
    """
    result = LeaderboardService.get_leaderboard_summary(db, user_id)
    
    if not result["categories"]:
        raise HTTPException(
            status_code=404,
            detail=f"User {user_id} has no activity yet"
        )
    
    return {
        "status": "success",
        "data": result,
    }
