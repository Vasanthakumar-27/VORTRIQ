"""
Pydantic schemas for ProjectChallenge, ProjectSubmission, and Feedback
"""

from datetime import datetime
from typing import Dict, List, Optional, Any
from pydantic import BaseModel, field_validator
import json


# ── Project Challenge schemas ─────────────────────────────────────────────────

class ProjectChallengeBase(BaseModel):
    title: str
    description: str
    difficulty: str = "beginner"
    # JSON dict string OR plain dict — normalised to JSON string on the way in
    project_files: str          # JSON: { "file.py": "code" }
    entry_file: str = "main.py"
    expected_output: str
    explanation: Optional[str] = None
    hint: Optional[str] = None
    bug_hints: Optional[str] = None      # JSON list
    skill_tags: Optional[str] = None     # JSON list
    time_limit: Optional[int] = None
    language: str = "python"
    order_index: int = 0


class ProjectChallengeCreate(ProjectChallengeBase):
    @field_validator("project_files", mode="before")
    @classmethod
    def normalise_files(cls, v: Any) -> str:
        if isinstance(v, dict):
            return json.dumps(v)
        return v


class ProjectChallengeUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    difficulty: Optional[str] = None
    project_files: Optional[str] = None
    entry_file: Optional[str] = None
    expected_output: Optional[str] = None
    explanation: Optional[str] = None
    hint: Optional[str] = None
    bug_hints: Optional[str] = None
    skill_tags: Optional[str] = None
    time_limit: Optional[int] = None
    language: Optional[str] = None
    is_active: Optional[bool] = None
    order_index: Optional[int] = None


class ProjectChallengeList(BaseModel):
    id: int
    title: str
    description: str
    difficulty: str
    entry_file: str
    language: str
    time_limit: Optional[int]
    order_index: int
    skill_tags: Optional[str]
    is_active: bool
    created_at: datetime
    # File names only (not code) for the listing view
    file_names: List[str] = []

    class Config:
        from_attributes = True


class ProjectChallengeDetail(ProjectChallengeList):
    project_files: str          # full JSON with code
    expected_output: str
    explanation: Optional[str]
    hint: Optional[str]
    bug_hints: Optional[str]


# ── Submission schemas ────────────────────────────────────────────────────────

class ProjectSubmitRequest(BaseModel):
    submitted_files: Dict[str, str]     # { "file.py": "user's code" }
    time_taken: Optional[float] = None  # seconds spent


class ProjectSubmitResponse(BaseModel):
    passed: bool
    actual_output: str
    expected_output: str
    execution_time: float
    error_output: Optional[str]
    score: Optional[float]
    explanation: Optional[str]
    status: str   # success / error / timeout


# ── Feedback schemas ──────────────────────────────────────────────────────────

class FeedbackCreate(BaseModel):
    category: str = "general"
    subject: str
    body: str
    scenario_id: Optional[int] = None
    project_challenge_id: Optional[int] = None


class FeedbackAdminUpdate(BaseModel):
    status: Optional[str] = None
    admin_note: Optional[str] = None


class FeedbackOut(BaseModel):
    id: int
    user_id: int
    category: str
    subject: str
    body: str
    scenario_id: Optional[int]
    project_challenge_id: Optional[int]
    status: str
    admin_note: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
