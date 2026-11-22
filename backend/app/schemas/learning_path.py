"""
Learning Path Schemas — API request/response models
"""

from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime
from app.models.learning_path import PathDifficulty
from app.schemas.scenario import ScenarioListItem


class LearningPathCreate(BaseModel):
    """Request to create a new learning path (admin only)."""
    title: str
    description: str
    difficulty: PathDifficulty
    estimated_hours: Optional[int] = None
    target_skills: Optional[List[str]] = None
    prerequisites: Optional[List[int]] = None  # path IDs
    icon_url: Optional[str] = None
    color: Optional[str] = "#3B82F6"
    scenario_ids: List[int] = []  # scenarios to add


class LearningPathUpdate(BaseModel):
    """Request to update an existing learning path (admin only)."""
    title: Optional[str] = None
    description: Optional[str] = None
    difficulty: Optional[PathDifficulty] = None
    estimated_hours: Optional[int] = None
    target_skills: Optional[List[str]] = None
    prerequisites: Optional[List[int]] = None
    icon_url: Optional[str] = None
    color: Optional[str] = None
    is_active: Optional[bool] = None


class LearningPathDetail(BaseModel):
    """Full detail of a learning path with scenarios."""
    id: int
    title: str
    description: str
    difficulty: PathDifficulty
    order_index: int
    is_active: bool
    estimated_hours: Optional[int] = None
    target_skills: Optional[List[str]] = None
    prerequisites: Optional[List[int]] = None
    icon_url: Optional[str] = None
    color: str
    created_at: datetime
    updated_at: datetime
    
    # Scenarios in this path (in sequence order)
    scenarios: List[ScenarioListItem] = []
    
    class Config:
        from_attributes = True


class LearningPathCard(BaseModel):
    """Compact learning path card for listings."""
    id: int
    title: str
    description: str
    difficulty: PathDifficulty
    icon_url: Optional[str] = None
    color: str
    estimated_hours: Optional[int] = None
    scenario_count: int = 0
    
    class Config:
        from_attributes = True


class LearningPathListResponse(BaseModel):
    """Response for listing learning paths."""
    paths: List[LearningPathCard]
    total: int


class UserLearningPathProgress(BaseModel):
    """User's progress in a specific learning path."""
    path_id: int
    path_title: str
    enrolled_at: datetime
    completed_at: Optional[datetime] = None
    progress_percent: int  # 0-100
    total_scenarios: int
    completed_scenarios: int
    
    class Config:
        from_attributes = True


class UserLearningPathsResponse(BaseModel):
    """User's all learning paths and enrollment status."""
    active: List[UserLearningPathProgress]  # in progress
    completed: List[UserLearningPathProgress]  # finished
    available: List[LearningPathCard]  # not yet enrolled


class EnrollRequest(BaseModel):
    """Request to enroll in a learning path."""
    learning_path_id: int


class LearningPathProgressUpdate(BaseModel):
    """Update user progress in a learning path."""
    scenario_id: int
    solved: bool
    time_taken: Optional[float] = None
    attempts: Optional[int] = None
