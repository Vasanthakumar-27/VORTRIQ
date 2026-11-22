"""
Progress Tracking Service — comprehensive user analytics and progress tracking
"""

from datetime import datetime, timedelta
from typing import List, Dict, Optional, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_, case
from app.models.user import User
from app.models.scenario import Scenario, UserProgress, DifficultyLevel, ScenarioMode
from app.models.submission import UserSubmission
from app.models.learning_path import LearningPath, user_learning_paths, learning_path_scenarios
from app.models.achievement import UserAchievement


class ProgressTrackingService:
    """Comprehensive service for user progress analytics and tracking."""
    
    @staticmethod
    def get_user_overview(db: Session, user_id: int) -> Dict:
        """Get high-level progress overview for user dashboard."""
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            return {}
        
        total_attempts = db.query(func.count(UserProgress.id)).filter(
            UserProgress.user_id == user_id
        ).scalar() or 0
        
        solved = db.query(func.count(UserProgress.id)).filter(
            UserProgress.user_id == user_id,
            UserProgress.is_correct == True,
        ).scalar() or 0
        
        avg_score = db.query(func.avg(UserProgress.score)).filter(
            UserProgress.user_id == user_id,
            UserProgress.is_correct == True,
        ).scalar() or 0
        
        total_xp = db.query(func.sum(UserProgress.score)).filter(
            UserProgress.user_id == user_id,
            UserProgress.is_correct == True,
        ).scalar() or 0
        
        achievements_count = db.query(func.count(UserAchievement.id)).filter(
            UserAchievement.user_id == user_id
        ).scalar() or 0
        
        last_active = db.query(UserProgress.created_at).filter(
            UserProgress.user_id == user_id
        ).order_by(UserProgress.created_at.desc()).first()
        
        today = datetime.utcnow().date()
        last_active_date = user.last_active_date.date() if user.last_active_date else None
        is_active_today = last_active_date == today
        
        return {
            "user_id": user_id,
            "username": user.username,
            "total_attempts": total_attempts,
            "scenarios_solved": solved,
            "accuracy_rate": (solved / total_attempts * 100) if total_attempts > 0 else 0,
            "average_score": float(avg_score) if avg_score else 0,
            "total_xp": int(total_xp) if total_xp else 0,
            "current_streak": user.current_streak,
            "longest_streak": user.longest_streak,
            "achievements_earned": achievements_count,
            "is_active_today": is_active_today,
            "last_active_date": user.last_active_date.isoformat() if user.last_active_date else None,
        }
    
    @staticmethod
    def get_progress_by_difficulty(db: Session, user_id: int) -> Dict[str, Dict]:
        """Get progress breakdown by difficulty level."""
        result = {}
        
        for difficulty in [DifficultyLevel.beginner, DifficultyLevel.intermediate, DifficultyLevel.advanced]:
            total = db.query(func.count(UserProgress.id)).join(
                Scenario, UserProgress.scenario_id == Scenario.id
            ).filter(
                UserProgress.user_id == user_id,
                Scenario.difficulty == difficulty,
            ).scalar() or 0
            
            solved = db.query(func.count(UserProgress.id)).join(
                Scenario, UserProgress.scenario_id == Scenario.id
            ).filter(
                UserProgress.user_id == user_id,
                UserProgress.is_correct == True,
                Scenario.difficulty == difficulty,
            ).scalar() or 0
            
            avg_time = db.query(func.avg(UserProgress.execution_time)).join(
                Scenario, UserProgress.scenario_id == Scenario.id
            ).filter(
                UserProgress.user_id == user_id,
                UserProgress.is_correct == True,
                Scenario.difficulty == difficulty,
            ).scalar() or 0
            
            result[difficulty.value] = {
                "total_attempts": total,
                "solved": solved,
                "success_rate": (solved / total * 100) if total > 0 else 0,
                "avg_execution_time": float(avg_time) if avg_time else 0,
            }
        
        return result
    
    @staticmethod
    def get_progress_by_mode(db: Session, user_id: int) -> Dict[str, Dict]:
        """Get progress breakdown by scenario mode (learning, practice, challenge)."""
        result = {}
        
        for mode in [ScenarioMode.learning, ScenarioMode.practice, ScenarioMode.challenge]:
            total = db.query(func.count(UserProgress.id)).join(
                Scenario, UserProgress.scenario_id == Scenario.id
            ).filter(
                UserProgress.user_id == user_id,
                Scenario.mode == mode,
            ).scalar() or 0
            
            solved = db.query(func.count(UserProgress.id)).join(
                Scenario, UserProgress.scenario_id == Scenario.id
            ).filter(
                UserProgress.user_id == user_id,
                UserProgress.is_correct == True,
                Scenario.mode == mode,
            ).scalar() or 0
            
            avg_attempts = db.query(func.avg(UserProgress.attempts_count)).join(
                Scenario, UserProgress.scenario_id == Scenario.id
            ).filter(
                UserProgress.user_id == user_id,
                Scenario.mode == mode,
            ).scalar() or 0
            
            result[mode.value] = {
                "total_attempts": total,
                "solved": solved,
                "success_rate": (solved / total * 100) if total > 0 else 0,
                "avg_attempts_per_scenario": float(avg_attempts) if avg_attempts else 0,
            }
        
        return result
    
    @staticmethod
    def get_scenario_progress(
        db: Session, user_id: int, scenario_id: int
    ) -> Optional[Dict]:
        """Get detailed progress on a specific scenario."""
        progress = db.query(UserProgress).filter(
            UserProgress.user_id == user_id,
            UserProgress.scenario_id == scenario_id,
        ).first()
        
        if not progress:
            return None
        
        scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
        
        return {
            "scenario_id": scenario_id,
            "scenario_title": scenario.title if scenario else "Unknown",
            "solved": progress.is_correct,
            "attempts": progress.attempts_count,
            "hints_used": progress.hints_used,
            "best_score": progress.score,
            "best_execution_time": progress.execution_time,
            "first_attempted": progress.created_at.isoformat(),
            "last_attempted": progress.updated_at.isoformat(),
            "solved_at": progress.solved_at.isoformat() if progress.solved_at else None,
            "time_to_solve": progress.time_taken,
        }
    
    @staticmethod
    def get_learning_path_progress(
        db: Session, user_id: int, path_id: int
    ) -> Optional[Dict]:
        """Get user's progress in a specific learning path."""
        # Get the path enrollment record
        enrollment = db.query(user_learning_paths).filter(
            user_learning_paths.c.user_id == user_id,
            user_learning_paths.c.learning_path_id == path_id,
        ).first()
        
        if not enrollment:
            return None
        
        path = db.query(LearningPath).filter(LearningPath.id == path_id).first()
        if not path:
            return None
        
        # Get scenarios in this path
        path_scenarios = db.query(Scenario).join(
            learning_path_scenarios,
            Scenario.id == learning_path_scenarios.c.scenario_id,
        ).filter(
            learning_path_scenarios.c.learning_path_id == path_id,
        ).all()
        
        scenario_ids = [s.id for s in path_scenarios]
        
        # Count solved scenarios
        solved_count = db.query(func.count(UserProgress.id)).filter(
            UserProgress.user_id == user_id,
            UserProgress.scenario_id.in_(scenario_ids),
            UserProgress.is_correct == True,
        ).scalar() or 0
        
        total_count = len(scenario_ids)
        progress_percent = (solved_count / total_count * 100) if total_count > 0 else 0
        
        return {
            "path_id": path_id,
            "path_title": path.title,
            "difficulty": path.difficulty.value,
            "total_scenarios": total_count,
            "solved_scenarios": solved_count,
            "progress_percent": progress_percent,
            "enrolled_at": enrollment[2].isoformat() if enrollment[2] else None,
            "completed_at": enrollment[3].isoformat() if enrollment[3] else None,
            "is_completed": progress_percent >= 100,
        }
    
    @staticmethod
    def get_recent_activity(db: Session, user_id: int, days: int = 7) -> List[Dict]:
        """Get user's activity in the last N days."""
        cutoff_date = datetime.utcnow() - timedelta(days=days)
        
        activities = db.query(UserProgress).filter(
            UserProgress.user_id == user_id,
            UserProgress.created_at >= cutoff_date,
        ).order_by(UserProgress.created_at.desc()).all()
        
        result = []
        for activity in activities:
            scenario = db.query(Scenario).filter(Scenario.id == activity.scenario_id).first()
            result.append({
                "date": activity.created_at.isoformat(),
                "scenario_id": activity.scenario_id,
                "scenario_title": scenario.title if scenario else "Unknown",
                "scenario_mode": scenario.mode.value if scenario else "unknown",
                "difficulty": scenario.difficulty.value if scenario else "unknown",
                "solved": activity.is_correct,
                "attempts": activity.attempts_count,
                "score": activity.score,
            })
        
        return result
    
    @staticmethod
    def get_activity_heatmap(db: Session, user_id: int, days: int = 30) -> Dict:
        """Get activity heatmap data (submissions per day)."""
        cutoff_date = datetime.utcnow() - timedelta(days=days)
        
        # Group by date
        daily_activity = db.query(
            func.date(UserProgress.created_at).label('date'),
            func.count(UserProgress.id).label('count'),
            func.sum(case((UserProgress.is_correct == True, 1), else_=0)).label('solved'),
        ).filter(
            UserProgress.user_id == user_id,
            UserProgress.created_at >= cutoff_date,
        ).group_by(
            func.date(UserProgress.created_at),
        ).all()
        
        heatmap = {}
        for date, count, solved in daily_activity:
            heatmap[date.isoformat()] = {
                "total_attempts": count,
                "solved": int(solved) if solved else 0,
            }
        
        return heatmap
    
    @staticmethod
    def compare_difficulty_progression(db: Session, user_id: int) -> Dict:
        """Track how user's performance changes as difficulty increases."""
        result = {}
        
        for difficulty in [DifficultyLevel.beginner, DifficultyLevel.intermediate, DifficultyLevel.advanced]:
            # Get most recent 5 attempts at this difficulty
            attempts = db.query(UserProgress).join(
                Scenario, UserProgress.scenario_id == Scenario.id,
            ).filter(
                UserProgress.user_id == user_id,
                Scenario.difficulty == difficulty,
            ).order_by(UserProgress.created_at.desc()).limit(5).all()
            
            if not attempts:
                continue
            
            avg_score = sum(a.score or 0 for a in attempts) / len(attempts) if attempts else 0
            success_rate = sum(1 for a in attempts if a.is_correct) / len(attempts) * 100
            
            result[difficulty.value] = {
                "recent_attempts": len(attempts),
                "success_rate": success_rate,
                "average_score": avg_score,
                "trend": "improving" if len(attempts) >= 2 and attempts[0].score > attempts[-1].score else "stable",
            }
        
        return result
    
    @staticmethod
    def get_time_stats(db: Session, user_id: int) -> Dict:
        """Get execution time statistics."""
        solved_attempts = db.query(UserProgress).filter(
            UserProgress.user_id == user_id,
            UserProgress.is_correct == True,
        ).all()
        
        if not solved_attempts:
            return {
                "average_execution_time": 0,
                "fastest_execution": 0,
                "slowest_execution": 0,
                "median_execution_time": 0,
                "total_solved_scenarios": 0,
            }
        
        times = [a.execution_time for a in solved_attempts if a.execution_time]
        times.sort()
        
        avg_time = sum(times) / len(times) if times else 0
        fastest = min(times) if times else 0
        slowest = max(times) if times else 0
        median = times[len(times)//2] if times else 0
        
        return {
            "average_execution_time": avg_time,
            "fastest_execution": fastest,
            "slowest_execution": slowest,
            "median_execution_time": median,
            "total_solved_scenarios": len(solved_attempts),
        }
    
    @staticmethod
    def export_progress_csv(db: Session, user_id: int) -> str:
        """Export user progress as CSV."""
        import csv
        import io
        
        output = io.StringIO()
        writer = csv.writer(output)
        
        # Write header
        writer.writerow([
            "Date", "Scenario", "Difficulty", "Mode",
            "Solved", "Attempts", "Hints", "Score", "Execution Time"
        ])
        
        # Get all progress records
        attempts = db.query(UserProgress).join(
            Scenario, UserProgress.scenario_id == Scenario.id,
        ).filter(
            UserProgress.user_id == user_id,
        ).order_by(UserProgress.created_at).all()
        
        for attempt in attempts:
            scenario = db.query(Scenario).filter(Scenario.id == attempt.scenario_id).first()
            writer.writerow([
                attempt.created_at.isoformat(),
                scenario.title if scenario else "Unknown",
                scenario.difficulty.value if scenario else "unknown",
                scenario.mode.value if scenario else "unknown",
                "Yes" if attempt.is_correct else "No",
                attempt.attempts_count,
                attempt.hints_used,
                attempt.score or "N/A",
                f"{attempt.execution_time:.3f}s",
            ])
        
        return output.getvalue()
