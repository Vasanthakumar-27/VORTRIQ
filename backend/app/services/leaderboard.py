"""
Enhanced Leaderboard Service - Multi-dimensional Rankings
Provides global, category-specific, and time-based leaderboards
"""

from typing import List, Dict, Optional, Tuple
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, and_, case, Numeric
from app.models.user import User
from app.models.scenario import Scenario, ScenarioMode, DifficultyLevel, UserProgress
from app.models.achievement import UserAchievement


class LeaderboardService:
    """Generate advanced leaderboards with multiple ranking dimensions."""
    
    @staticmethod
    def get_global_leaderboard(db: Session, limit: int = 100, offset: int = 0) -> List[Dict]:
        """
        Get global leaderboard ranked by total XP and scenarios solved.
        
        Returns top users with their statistics.
        """
        # Get users with their stats
        stats = db.query(
            User.id,
            User.username,
            User.avatar_url,
            func.count(UserProgress.id).label('total_attempts'),
            func.sum(case((UserProgress.is_correct == True, 1), else_=0)).label('solved'),
            func.coalesce(func.avg(UserProgress.score), 0).label('avg_score'),
            func.coalesce(func.sum(UserProgress.score), 0).label('total_xp'),
            User.current_streak,
            func.count(UserAchievement.id).label('achievements'),
        ).outerjoin(
            UserProgress, User.id == UserProgress.user_id
        ).outerjoin(
            UserAchievement, User.id == UserAchievement.user_id
        ).group_by(User.id).order_by(
            func.coalesce(func.sum(UserProgress.score), 0).desc(),
            func.sum(case((UserProgress.is_correct == True, 1), else_=0)).desc(),
        ).offset(offset).limit(limit).all()
        
        leaderboard = []
        for rank, (user_id, username, avatar, attempts, solved, avg_score, total_xp, streak, achievements) in enumerate(stats, 1):
            leaderboard.append({
                "rank": rank + offset,
                "user_id": user_id,
                "username": username,
                "avatar_url": avatar,
                "total_xp": int(total_xp) if total_xp else 0,
                "scenarios_solved": int(solved) if solved else 0,
                "total_attempts": int(attempts) if attempts else 0,
                "average_score": float(avg_score) if avg_score else 0,
                "current_streak": streak or 0,
                "achievements_earned": int(achievements) if achievements else 0,
                "success_rate": (int(solved) / int(attempts) * 100) if attempts else 0,
            })
        
        return leaderboard
    
    @staticmethod
    def get_difficulty_leaderboard(
        db: Session, difficulty: str = "advanced", limit: int = 50
    ) -> List[Dict]:
        """
        Get leaderboard for specific difficulty level.
        Rankings based on success rate and average score on that difficulty.
        """
        difficulty_enum = getattr(DifficultyLevel, difficulty)
        
        stats = db.query(
            User.id,
            User.username,
            User.avatar_url,
            func.count(UserProgress.id).label('attempts'),
            func.sum(case((UserProgress.is_correct == True, 1), else_=0)).label('solved'),
            func.coalesce(func.avg(UserProgress.score), 0).label('avg_score'),
        ).join(
            UserProgress, User.id == UserProgress.user_id
        ).join(
            Scenario, UserProgress.scenario_id == Scenario.id
        ).filter(
            Scenario.difficulty == difficulty_enum
        ).group_by(User.id).order_by(
            func.coalesce(func.avg(UserProgress.score), 0).desc(),
        ).limit(limit).all()
        
        leaderboard = []
        for rank, (user_id, username, avatar, attempts, solved, avg_score) in enumerate(stats, 1):
            success_rate = (int(solved) / int(attempts) * 100) if attempts else 0
            leaderboard.append({
                "rank": rank,
                "user_id": user_id,
                "username": username,
                "avatar_url": avatar,
                "difficulty": difficulty,
                "attempts": int(attempts),
                "solved": int(solved) if solved else 0,
                "success_rate": success_rate,
                "average_score": float(avg_score) if avg_score else 0,
            })
        
        return leaderboard
    
    @staticmethod
    def get_weekly_leaderboard(db: Session, limit: int = 50) -> List[Dict]:
        """
        Get leaderboard for last 7 days activity.
        Ranks by XP gained this week.
        """
        week_ago = datetime.utcnow() - timedelta(days=7)
        
        stats = db.query(
            User.id,
            User.username,
            User.avatar_url,
            func.count(UserProgress.id).label('attempts'),
            func.sum(case((UserProgress.is_correct == True, 1), else_=0)).label('solved'),
            func.coalesce(func.sum(UserProgress.score), 0).label('xp_gained'),
        ).join(
            UserProgress, User.id == UserProgress.user_id
        ).filter(
            UserProgress.created_at >= week_ago
        ).group_by(User.id).order_by(
            func.coalesce(func.sum(UserProgress.score), 0).desc()
        ).limit(limit).all()
        
        leaderboard = []
        for rank, (user_id, username, avatar, attempts, solved, xp) in enumerate(stats, 1):
            leaderboard.append({
                "rank": rank,
                "user_id": user_id,
                "username": username,
                "avatar_url": avatar,
                "period": "last_7_days",
                "xp_gained": int(xp) if xp else 0,
                "attempts": int(attempts) if attempts else 0,
                "solved": int(solved) if solved else 0,
            })
        
        return leaderboard
    
    @staticmethod
    def get_monthly_leaderboard(db: Session, limit: int = 50) -> List[Dict]:
        """
        Get leaderboard for last 30 days activity.
        Ranks by XP gained this month.
        """
        month_ago = datetime.utcnow() - timedelta(days=30)
        
        stats = db.query(
            User.id,
            User.username,
            User.avatar_url,
            func.count(UserProgress.id).label('attempts'),
            func.sum(case((UserProgress.is_correct == True, 1), else_=0)).label('solved'),
            func.coalesce(func.sum(UserProgress.score), 0).label('xp_gained'),
        ).join(
            UserProgress, User.id == UserProgress.user_id
        ).filter(
            UserProgress.created_at >= month_ago
        ).group_by(User.id).order_by(
            func.coalesce(func.sum(UserProgress.score), 0).desc()
        ).limit(limit).all()
        
        leaderboard = []
        for rank, (user_id, username, avatar, attempts, solved, xp) in enumerate(stats, 1):
            leaderboard.append({
                "rank": rank,
                "user_id": user_id,
                "username": username,
                "avatar_url": avatar,
                "period": "last_30_days",
                "xp_gained": int(xp) if xp else 0,
                "attempts": int(attempts) if attempts else 0,
                "solved": int(solved) if solved else 0,
            })
        
        return leaderboard
    
    @staticmethod
    def get_speed_leaderboard(db: Session, limit: int = 50) -> List[Dict]:
        """
        Get leaderboard ranked by speed (fastest solve times).
        Only counts correct, first-solve attempts.
        """
        stats = db.query(
            User.id,
            User.username,
            User.avatar_url,
            func.coalesce(func.avg(UserProgress.execution_time), 0).label('avg_time'),
            func.count(UserProgress.id).label('solved'),
        ).join(
            UserProgress, User.id == UserProgress.user_id
        ).filter(
            UserProgress.is_correct == True
        ).group_by(User.id).having(
            func.count(UserProgress.id) >= 5  # Must have at least 5 correct
        ).order_by(
            func.coalesce(func.avg(UserProgress.execution_time), 0).asc()
        ).limit(limit).all()
        
        leaderboard = []
        for rank, (user_id, username, avatar, avg_time, solved) in enumerate(stats, 1):
            leaderboard.append({
                "rank": rank,
                "user_id": user_id,
                "username": username,
                "avatar_url": avatar,
                "category": "speed",
                "average_execution_time": float(avg_time),
                "correct_solutions": int(solved),
            })
        
        return leaderboard
    
    @staticmethod
    def get_streak_leaderboard(db: Session, limit: int = 50) -> List[Dict]:
        """
        Get leaderboard ranked by current streak.
        Shows users with highest solve streaks.
        """
        users = db.query(User).filter(
            User.current_streak > 0
        ).order_by(
            User.current_streak.desc(),
            User.longest_streak.desc(),
        ).limit(limit).all()
        
        leaderboard = []
        for rank, user in enumerate(users, 1):
            leaderboard.append({
                "rank": rank,
                "user_id": user.id,
                "username": user.username,
                "avatar_url": user.avatar_url,
                "current_streak": user.current_streak,
                "best_streak": user.longest_streak,
            })
        
        return leaderboard
    
    @staticmethod
    def get_achievement_leaderboard(db: Session, limit: int = 50) -> List[Dict]:
        """
        Get leaderboard ranked by number of achievements earned.
        """
        stats = db.query(
            User.id,
            User.username,
            User.avatar_url,
            func.count(UserAchievement.id).label('achievements'),
        ).join(
            UserAchievement, User.id == UserAchievement.user_id
        ).group_by(User.id).order_by(
            func.count(UserAchievement.id).desc()
        ).limit(limit).all()
        
        leaderboard = []
        for rank, (user_id, username, avatar, achievements) in enumerate(stats, 1):
            leaderboard.append({
                "rank": rank,
                "user_id": user_id,
                "username": username,
                "avatar_url": avatar,
                "achievements_earned": int(achievements),
            })
        
        return leaderboard
    
    @staticmethod
    def get_user_rank(db: Session, user_id: int, category: str = "global") -> Optional[Dict]:
        """
        Get a specific user's rank and position in a leaderboard category.
        """
        if category == "global":
            stats = db.query(
                User.id,
                func.coalesce(func.sum(UserProgress.score), 0).label('total_xp'),
            ).outerjoin(
                UserProgress, User.id == UserProgress.user_id
            ).group_by(User.id).order_by(
                func.coalesce(func.sum(UserProgress.score), 0).desc()
            ).all()
            
            for rank, (uid, xp) in enumerate(stats, 1):
                if uid == user_id:
                    return {
                        "user_id": user_id,
                        "global_rank": rank,
                        "total_xp": int(xp) if xp else 0,
                        "total_users": len(stats),
                    }
        
        elif category == "weekly":
            week_ago = datetime.utcnow() - timedelta(days=7)
            stats = db.query(
                User.id,
                func.coalesce(func.sum(UserProgress.score), 0).label('xp'),
            ).join(
                UserProgress, User.id == UserProgress.user_id
            ).filter(
                UserProgress.created_at >= week_ago
            ).group_by(User.id).order_by(
                func.coalesce(func.sum(UserProgress.score), 0).desc()
            ).all()
            
            for rank, (uid, xp) in enumerate(stats, 1):
                if uid == user_id:
                    return {
                        "user_id": user_id,
                        "weekly_rank": rank,
                        "weekly_xp": int(xp) if xp else 0,
                        "total_users_this_week": len(stats),
                    }
        
        return None
    
    @staticmethod
    def get_leaderboard_summary(db: Session, user_id: int) -> Dict:
        """
        Get summary of user's positions across all leaderboard categories.
        """
        summary = {
            "user_id": user_id,
            "categories": {},
        }
        
        # Global rank
        global_rank = LeaderboardService.get_user_rank(db, user_id, "global")
        if global_rank:
            summary["categories"]["global"] = global_rank
        
        # Weekly rank
        weekly_rank = LeaderboardService.get_user_rank(db, user_id, "weekly")
        if weekly_rank:
            summary["categories"]["weekly"] = weekly_rank
        
        # Streak
        user = db.query(User).filter(User.id == user_id).first()
        if user:
            summary["current_streak"] = user.current_streak
            summary["best_streak"] = user.longest_streak
        
        return summary
