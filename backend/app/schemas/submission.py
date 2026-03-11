"""
Submission Schemas — request/response for submission history
"""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel


class SubmissionRecord(BaseModel):
    """A single submission history record."""
    id: int
    scenario_id: Optional[int] = None
    scenario_title: Optional[str] = None
    scenario_mode: Optional[str] = None
    language: str = "python"
    passed: bool
    score: Optional[float] = None
    execution_time: float
    attempts_count: int
    hints_used: int
    submitted_at: datetime

    class Config:
        from_attributes = True


class SubmissionListResponse(BaseModel):
    submissions: List[SubmissionRecord]
    total: int
