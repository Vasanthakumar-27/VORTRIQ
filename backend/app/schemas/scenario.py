from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel
from app.models.scenario import DifficultyLevel, ScenarioMode


class ScenarioBase(BaseModel):
    id: int
    title: str
    description: str
    bug_type: str
    mode: ScenarioMode
    difficulty: DifficultyLevel
    order_index: int
    hint: Optional[str] = None


class ScenarioDetail(ScenarioBase):
    """Full scenario detail — sent to the editor. Does NOT include expected_output."""
    buggy_code: str

    class Config:
        from_attributes = True


class ScenarioListItem(ScenarioBase):
    """Compact card shown in listings."""
    class Config:
        from_attributes = True


class ScenarioListResponse(BaseModel):
    scenarios: List[ScenarioListItem]
    total: int


class ScenarioSubmitRequest(BaseModel):
    code: str


class ScenarioSubmitResponse(BaseModel):
    passed: bool
    actual_output: str
    expected_output: str       # always revealed so user can see the target
    execution_time: float
    attempts_count: int
    explanation: Optional[str] = None   # revealed only on pass


class UserProgressResponse(BaseModel):
    user_id: int
    total_attempts: int
    correct_count: int
    accuracy_rate: float
    scenarios_solved: List[int]         # list of solved scenario ids

    class Config:
        from_attributes = True
