"""
VORTRIQ Database Models
Import all models here for Alembic migrations
"""

from app.models.user import User
from app.models.scenario import Scenario, UserProgress, ScenarioMode, DifficultyLevel
from app.models.submission import UserSubmission
from app.models.achievement import Achievement, UserAchievement
from app.models.project import ProjectChallenge, ProjectSubmission, Feedback, ProjectDifficulty, FeedbackCategory, FeedbackStatus

__all__ = [
    "User", "Scenario", "UserProgress", "ScenarioMode", "DifficultyLevel",
    "UserSubmission", "Achievement", "UserAchievement",
    "ProjectChallenge", "ProjectSubmission", "Feedback",
    "ProjectDifficulty", "FeedbackCategory", "FeedbackStatus",
]
