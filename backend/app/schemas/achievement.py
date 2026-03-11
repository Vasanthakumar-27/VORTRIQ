"""
Achievement Schemas
"""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel


class AchievementResponse(BaseModel):
    key: str
    name: str
    description: str
    icon: str
    xp_reward: int
    category: str
    earned: bool = False
    earned_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserAchievementsResponse(BaseModel):
    achievements: List[AchievementResponse]
    earned_count: int
    total_count: int
    total_xp_from_achievements: int


class NewAchievementNotification(BaseModel):
    key: str
    name: str
    description: str
    icon: str
    xp_reward: int
