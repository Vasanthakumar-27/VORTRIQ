"""
UserSubmission Model — records every scenario attempt for history
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, Float, ForeignKey
from app.database import Base


class UserSubmission(Base):
    """Immutable log of every scenario submission made by a user."""

    __tablename__ = "user_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    scenario_id = Column(Integer, ForeignKey("scenarios.id", ondelete="SET NULL"), nullable=True, index=True)
    # REMOVED: scenario_title and scenario_mode (denormalized columns)
    # These are now fetched on-demand from the scenarios table to avoid stale data
    # when scenarios are updated. See submission_service._enrich_submission_with_scenario_data()
    language = Column(String(20), default="python", nullable=False)
    code_snippet = Column(Text, nullable=True)            # first 800 chars stored for history
    passed = Column(Boolean, default=False, nullable=False)
    score = Column(Float, nullable=True)
    execution_time = Column(Float, default=0.0)
    attempts_count = Column(Integer, default=1)
    hints_used = Column(Integer, default=0)
    submitted_at = Column(DateTime, default=datetime.utcnow, index=True)

    def __repr__(self):
        return f"<UserSubmission(id={self.id}, user={self.user_id}, scenario={self.scenario_id}, passed={self.passed})>"
