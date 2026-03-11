"""
Achievement + UserAchievement Models
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from app.database import Base


class Achievement(Base):
    """Global catalogue of achievements that can be earned."""

    __tablename__ = "achievements"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    description = Column(String(300), nullable=False)
    icon = Column(String(10), nullable=False)   # single emoji
    xp_reward = Column(Integer, default=50, nullable=False)
    category = Column(String(50), default="general", nullable=False)

    def __repr__(self):
        return f"<Achievement(key={self.key!r}, name={self.name!r})>"


class UserAchievement(Base):
    """Records which achievements a specific user has earned."""

    __tablename__ = "user_achievements"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    achievement_key = Column(String(50), nullable=False, index=True)
    earned_at = Column(DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<UserAchievement(user={self.user_id}, key={self.achievement_key!r})>"
