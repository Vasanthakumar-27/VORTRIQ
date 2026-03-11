"""
ProjectChallenge + ProjectSubmission + Feedback Models
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, Float, ForeignKey, Enum
from sqlalchemy.orm import relationship
import enum
from app.database import Base


class ProjectDifficulty(str, enum.Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class ProjectChallenge(Base):
    """
    A multi-file mini-project debugging challenge.

    project_files: JSON  — { "filename": "code content", ... }
    entry_file:    str   — which file to run (e.g. "main.py")
    expected_output: str — exact stdout to compare against
    skill_tags: JSON     — ["debugging", "algorithm_thinking", ...]
    """

    __tablename__ = "project_challenges"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    difficulty = Column(Enum(ProjectDifficulty), nullable=False, default=ProjectDifficulty.beginner)
    # JSON dict: { "order.py": "...code...", "utils.py": "...code..." }
    project_files = Column(Text, nullable=False)
    entry_file = Column(String(100), nullable=False, default="main.py")
    expected_output = Column(Text, nullable=False)
    explanation = Column(Text, nullable=True)
    hint = Column(Text, nullable=True)
    # JSON list of bug descriptions: ["bug in order.py line 12", ...]
    bug_hints = Column(Text, nullable=True)
    # JSON list: ["debugging", "algorithm_thinking", "system_design", "performance_optimization"]
    skill_tags = Column(Text, nullable=True)
    # Time limit in seconds (null = no limit)
    time_limit = Column(Integer, nullable=True)
    language = Column(String(20), nullable=False, default="python")
    is_active = Column(Boolean, default=True)
    order_index = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    submissions = relationship("ProjectSubmission", back_populates="challenge")

    def __repr__(self):
        return f"<ProjectChallenge(id={self.id}, title={self.title!r})>"


class ProjectSubmission(Base):
    """Records each user attempt at a ProjectChallenge."""

    __tablename__ = "project_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    challenge_id = Column(Integer, ForeignKey("project_challenges.id"), nullable=False, index=True)
    # JSON dict matching project_files structure — user's submitted code
    submitted_files = Column(Text, nullable=False)
    actual_output = Column(Text, default="")
    is_correct = Column(Boolean, default=False)
    execution_time = Column(Float, default=0.0)
    score = Column(Float, nullable=True)
    time_taken = Column(Float, nullable=True)       # seconds spent before submitting
    error_output = Column(Text, nullable=True)
    submitted_at = Column(DateTime, default=datetime.utcnow)

    challenge = relationship("ProjectChallenge", back_populates="submissions")

    def __repr__(self):
        return f"<ProjectSubmission(user={self.user_id}, challenge={self.challenge_id}, correct={self.is_correct})>"


# ── Feedback system ───────────────────────────────────────────────────────────

class FeedbackCategory(str, enum.Enum):
    bug_report = "bug_report"
    feature_request = "feature_request"
    content_issue = "content_issue"
    general = "general"
    praise = "praise"


class FeedbackStatus(str, enum.Enum):
    open = "open"
    in_review = "in_review"
    resolved = "resolved"
    closed = "closed"


class Feedback(Base):
    """User-submitted feedback / bug reports / feature requests."""

    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    category = Column(Enum(FeedbackCategory), nullable=False, default=FeedbackCategory.general)
    subject = Column(String(200), nullable=False)
    body = Column(Text, nullable=False)
    # Optional: link to a specific scenario or project challenge
    scenario_id = Column(Integer, ForeignKey("scenarios.id"), nullable=True)
    project_challenge_id = Column(Integer, ForeignKey("project_challenges.id"), nullable=True)
    # Admin response
    status = Column(Enum(FeedbackStatus), nullable=False, default=FeedbackStatus.open)
    admin_note = Column(Text, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self):
        return f"<Feedback(id={self.id}, user={self.user_id}, category={self.category})>"
