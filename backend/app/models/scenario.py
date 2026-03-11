"""
Scenario + UserProgress Models
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, Float, ForeignKey, Enum
from sqlalchemy.orm import relationship
import enum
from app.database import Base


class DifficultyLevel(str, enum.Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class ScenarioMode(str, enum.Enum):
    learning = "learning"
    practice = "practice"
    challenge = "challenge"


class ScenarioType(str, enum.Enum):
    debugging = "debugging"
    optimization = "optimization"
    bug_fix = "bug_fix"


class Scenario(Base):
    """A Python debugging scenario presented to users."""

    __tablename__ = "scenarios"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    buggy_code = Column(Text, nullable=False)
    expected_output = Column(Text, nullable=False)   # exact stdout expected
    hint = Column(Text, nullable=True)
    explanation = Column(Text, nullable=True)        # shown after solved
    bug_type = Column(String(100), nullable=False)   # e.g. "ZeroDivisionError"
    scenario_type = Column(String(50), nullable=True, default="debugging")  # debugging / optimization / bug_fix
    time_limit = Column(Integer, nullable=True)      # seconds; None = no limit
    mode = Column(Enum(ScenarioMode), nullable=False)
    difficulty = Column(Enum(DifficultyLevel), nullable=False)
    order_index = Column(Integer, default=0)         # display order within mode
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    # Primary language this scenario targets (python / javascript / java / cpp)
    language = Column(String(20), nullable=True, default="python")
    # JSON array of enabled language keys, e.g. '["python","javascript"]'
    # NULL means all supported languages are allowed
    languages_enabled = Column(Text, nullable=True)
    # JSON string: [{"input": str, "expected_output": str}]
    test_cases = Column(Text, nullable=True)

    attempts = relationship("UserProgress", back_populates="scenario")

    def __repr__(self):
        return f"<Scenario(id={self.id}, title={self.title!r}, mode={self.mode})>"


class UserProgress(Base):
    """Tracks each attempt a user makes on a scenario."""

    __tablename__ = "user_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    scenario_id = Column(Integer, ForeignKey("scenarios.id"), nullable=False, index=True)
    submitted_code = Column(Text, nullable=False)
    actual_output = Column(Text, default="")
    is_correct = Column(Boolean, default=False)
    execution_time = Column(Float, default=0.0)
    attempts_count = Column(Integer, default=1)
    hints_used = Column(Integer, default=0)
    time_taken = Column(Float, nullable=True)         # seconds elapsed on first correct solve
    score = Column(Float, nullable=True)              # computed score (challenge mode)
    solved_at = Column(DateTime, nullable=True)   # set when first correct
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    scenario = relationship("Scenario", back_populates="attempts")

    def __repr__(self):
        return f"<UserProgress(user={self.user_id}, scenario={self.scenario_id}, correct={self.is_correct})>"
