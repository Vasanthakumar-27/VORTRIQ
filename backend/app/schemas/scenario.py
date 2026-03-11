from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel
from app.models.scenario import DifficultyLevel, ScenarioMode


class ScenarioBase(BaseModel):
    id: int
    title: str
    description: str
    bug_type: str
    scenario_type: Optional[str] = None
    time_limit: Optional[int] = None
    mode: ScenarioMode
    difficulty: DifficultyLevel
    order_index: int
    hint: Optional[str] = None
    language: Optional[str] = "python"
    languages_enabled: Optional[str] = None  # JSON array string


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
    language: str = "python"
    hints_used: int = 0
    time_taken: Optional[float] = None   # seconds elapsed on client side


class TestCaseResult(BaseModel):
    input: str
    expected: str
    actual: str
    passed: bool
    execution_time: float
    error: str = ""


class ScoreBreakdown(BaseModel):
    score: float
    base: float
    time_penalty: Optional[float] = None
    hint_penalty: float
    attempt_penalty: float


class ScenarioSubmitResponse(BaseModel):
    passed: bool
    actual_output: str
    expected_output: str       # always revealed so user can see the target
    execution_time: float
    attempts_count: int
    hints_used: int = 0
    time_taken: Optional[float] = None
    score: Optional[float] = None
    score_breakdown: Optional[ScoreBreakdown] = None
    explanation: Optional[str] = None   # revealed only on pass
    test_case_results: Optional[List[TestCaseResult]] = None
    new_achievements: Optional[List[dict]] = None  # newly unlocked achievements
    xp_gained: Optional[int] = None
    streak: Optional[int] = None


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    username: str
    total_score: float
    simulations_completed: int
    average_time: Optional[float] = None


class LeaderboardResponse(BaseModel):
    entries: List[LeaderboardEntry]


class CapabilityTrendItem(BaseModel):
    solved_at: Optional[str] = None
    score: Optional[float] = None
    scenario_title: str


class CapabilityReportResponse(BaseModel):
    avg_score: Optional[float] = None
    avg_solve_time: Optional[float] = None
    difficulty_achieved: Optional[str] = None
    trend: List[CapabilityTrendItem] = []


class UserProgressResponse(BaseModel):
    user_id: int
    total_attempts: int
    correct_count: int
    accuracy_rate: float
    scenarios_solved: List[int]         # list of solved scenario ids

    class Config:
        from_attributes = True


# ── Admin schemas ──────────────────────────────────────────────────────────────

class ScenarioCreate(BaseModel):
    title: str
    description: str
    buggy_code: str
    expected_output: str
    hint: Optional[str] = None
    explanation: Optional[str] = None
    bug_type: str
    scenario_type: Optional[str] = "debugging"
    time_limit: Optional[int] = None
    mode: ScenarioMode
    difficulty: DifficultyLevel
    order_index: int = 0
    test_cases: Optional[str] = None  # JSON string
    language: Optional[str] = "python"
    languages_enabled: Optional[str] = None  # JSON array string


class ScenarioUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    buggy_code: Optional[str] = None
    expected_output: Optional[str] = None
    hint: Optional[str] = None
    explanation: Optional[str] = None
    bug_type: Optional[str] = None
    scenario_type: Optional[str] = None
    time_limit: Optional[int] = None
    mode: Optional[ScenarioMode] = None
    difficulty: Optional[DifficultyLevel] = None
    order_index: Optional[int] = None
    is_active: Optional[bool] = None
    test_cases: Optional[str] = None
    language: Optional[str] = None
    languages_enabled: Optional[str] = None


class ScenarioAdminDetail(BaseModel):
    """Full scenario including expected_output for admin use only."""
    id: int
    title: str
    description: str
    bug_type: str
    scenario_type: Optional[str] = None
    time_limit: Optional[int] = None
    mode: ScenarioMode
    difficulty: DifficultyLevel
    order_index: int
    hint: Optional[str] = None
    buggy_code: str
    expected_output: str
    explanation: Optional[str] = None
    is_active: bool
    test_cases: Optional[str] = None
    language: Optional[str] = "python"
    languages_enabled: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

