"""
Learning Path Model — Structured learning sequences for users
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey, Table, Enum
from sqlalchemy.orm import relationship
import enum
from app.database import Base


# Association table for many-to-many: LearningPath <-> Scenario
learning_path_scenarios = Table(
    "learning_path_scenarios",
    Base.metadata,
    Column("learning_path_id", Integer, ForeignKey("learning_paths.id"), primary_key=True),
    Column("scenario_id", Integer, ForeignKey("scenarios.id"), primary_key=True),
    Column("sequence_order", Integer, nullable=False),  # position in path
)


# Association table for many-to-many: User <-> LearningPath (enrolled)
user_learning_paths = Table(
    "user_learning_paths",
    Base.metadata,
    Column("user_id", Integer, ForeignKey("users.id"), primary_key=True),
    Column("learning_path_id", Integer, ForeignKey("learning_paths.id"), primary_key=True),
    Column("enrolled_at", DateTime, default=datetime.utcnow),
    Column("completed_at", DateTime, nullable=True),
    Column("progress_percent", Integer, default=0),  # 0-100
)


class PathDifficulty(str, enum.Enum):
    """Difficulty level of the entire learning path."""
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class LearningPath(Base):
    """
    A structured learning path that groups scenarios in a pedagogical sequence.
    
    Users enroll in paths to follow a curated progression of learning/practice/challenge scenarios.
    """
    
    __tablename__ = "learning_paths"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    difficulty = Column(Enum(PathDifficulty), nullable=False)
    order_index = Column(Integer, default=0)  # display order
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Learning path metadata
    estimated_hours = Column(Integer, nullable=True)  # estimated time to complete
    target_skills = Column(Text, nullable=True)  # JSON array of skill tags
    prerequisites = Column(Text, nullable=True)  # JSON array of learning_path_ids
    icon_url = Column(String(500), nullable=True)
    color = Column(String(50), default="#3B82F6")  # tailwind color
    
    # Relationships
    scenarios = relationship(
        "Scenario",
        secondary=learning_path_scenarios,
        backref="learning_paths",
        lazy="select",
    )
    
    enrolled_users = relationship(
        "User",
        secondary=user_learning_paths,
        backref="enrolled_paths",
        lazy="select",
    )
    
    def __repr__(self):
        return f"<LearningPath(id={self.id}, title={self.title}, difficulty={self.difficulty})>"
