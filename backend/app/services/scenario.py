"""
Scenario + UserProgress service layer.
"""

from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func
import time
import threading
import json

from app.models.scenario import Scenario, UserProgress, ScenarioMode
from app.models.user import User
from app.services.code_executor import CodeExecutor
from app.services.scoring_service import calculate_score, score_breakdown


executor = CodeExecutor()

# ── Simple in-process TTL cache for scenario list queries ─────────────────────
# Avoids re-querying the scenarios table on every request (scenarios change rarely).
_SCENARIO_CACHE: dict = {}
_SCENARIO_CACHE_TTL: int = 300  # seconds
_CACHE_LOCK = threading.Lock()


def _cache_get(key: str):
    with _CACHE_LOCK:
        entry = _SCENARIO_CACHE.get(key)
        if entry and (time.monotonic() - entry["ts"]) < _SCENARIO_CACHE_TTL:
            return entry["data"]
    return None


def _cache_set(key: str, data) -> None:
    with _CACHE_LOCK:
        _SCENARIO_CACHE[key] = {"data": data, "ts": time.monotonic()}


def invalidate_scenario_cache() -> None:
    """Call this after any write that changes the scenarios table."""
    with _CACHE_LOCK:
        _SCENARIO_CACHE.clear()


# ── Scenario queries ──────────────────────────────────────────────────────────

def get_scenarios_by_mode(db: Session, mode: ScenarioMode) -> List[Scenario]:
    cache_key = f"scenarios_by_mode_{mode.value}"
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached
    result = (
        db.query(Scenario)
        .filter(Scenario.mode == mode, Scenario.is_active.is_(True))
        .order_by(Scenario.order_index)
        .all()
    )
    _cache_set(cache_key, result)
    return result


def get_scenario(db: Session, scenario_id: int) -> Optional[Scenario]:
    cache_key = f"scenario_{scenario_id}"
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached
    result = (
        db.query(Scenario)
        .filter(Scenario.id == scenario_id, Scenario.is_active.is_(True))
        .first()
    )
    if result:
        _cache_set(cache_key, result)
    return result


# ── Submission / evaluation ───────────────────────────────────────────────────

def submit_solution(
    db: Session,
    user_id: int,
    scenario_id: int,
    submitted_code: str,
    hints_used: int = 0,
    time_taken: float = None,
    language: str = "python",
):
    """Run submitted_code, compare against expected_output or test_cases, persist result."""
    # Import here to avoid circular imports
    from app.services import submission_service, achievement_service
    from app.models.user import User as UserModel

    scenario = get_scenario(db, scenario_id)
    if scenario is None:
        return None, "Scenario not found"

    user = db.query(UserModel).filter(UserModel.id == user_id).first()

    # ── Determine execution mode: multi-test-case vs single expected_output ──
    test_cases_json = getattr(scenario, 'test_cases', None)
    test_cases = None
    if test_cases_json:
        try:
            test_cases = json.loads(test_cases_json)
        except (json.JSONDecodeError, TypeError):
            test_cases = None

    test_case_results = None

    if test_cases:
        # ── Multi-test-case execution ──
        tc_result = CodeExecutor.execute_test_cases(submitted_code, test_cases, language=language)
        passed = tc_result["all_passed"]
        test_case_results = tc_result["results"]
        actual = test_case_results[0]["actual"] if test_case_results else ""
        expected = (scenario.expected_output or "").strip()
        exec_time = tc_result["total_execution_time"]
    else:
        # ── Simple single-output execution ──
        result = executor.execute(submitted_code, language=language)
        actual = (result.get("output") or "").strip()
        expected = (scenario.expected_output or "").strip()
        passed = actual == expected
        exec_time = result.get("execution_time", 0.0)

    # Find or create the progress row for this user+scenario pair
    progress = (
        db.query(UserProgress)
        .filter(UserProgress.user_id == user_id, UserProgress.scenario_id == scenario_id)
        .first()
    )

    if progress is None:
        progress = UserProgress(
            user_id=user_id,
            scenario_id=scenario_id,
            submitted_code=submitted_code,
            actual_output=actual,
            is_correct=passed,
            execution_time=exec_time,
            attempts_count=1,
            hints_used=hints_used,
            time_taken=time_taken if passed else None,
            score=calculate_score(
                passed=passed,
                time_taken=time_taken,
                time_limit=scenario.time_limit,
                hints_used=hints_used,
                attempts_count=1,
            ) if passed else None,
            solved_at=datetime.utcnow() if passed else None,
        )
        db.add(progress)
    else:
        progress.attempts_count += 1
        progress.submitted_code = submitted_code
        progress.actual_output = actual
        progress.execution_time = exec_time
        progress.hints_used = max(progress.hints_used, hints_used)
        if passed and not progress.is_correct:
            progress.is_correct = True
            progress.solved_at = datetime.utcnow()
            progress.time_taken = time_taken
            progress.score = calculate_score(
                passed=True,
                time_taken=time_taken,
                time_limit=scenario.time_limit,
                hints_used=progress.hints_used,
                attempts_count=progress.attempts_count,
            )
        progress.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(progress)

    # ── Record submission in history ──
    mode_val = scenario.mode.value if hasattr(scenario.mode, 'value') else str(scenario.mode)
    submission_service.record_submission(
        db,
        user_id=user_id,
        scenario_id=scenario_id,
        scenario_title=scenario.title,
        scenario_mode=mode_val,
        language=language,
        code=submitted_code,
        passed=passed,
        score=progress.score,
        execution_time=exec_time,
        attempts_count=progress.attempts_count,
        hints_used=hints_used,
    )

    # ── Streak + XP + achievements (only on correct solves) ──
    new_achievements = []
    xp_gained = 0
    streak = None

    if passed and user:
        # XP per difficulty
        xp_map = {"beginner": 10, "intermediate": 20, "advanced": 30}
        diff_val = scenario.difficulty.value if hasattr(scenario.difficulty, 'value') else str(scenario.difficulty)
        base_xp = xp_map.get(diff_val, 10)
        # Bonus XP for high score
        score_bonus = int((progress.score or 0) / 20) * 5
        xp_gained = base_xp + score_bonus

        from app.services.user import UserService
        user_service = UserService(db)
        user = user_service.update_streak_and_xp(user, xp_gain=xp_gained)
        streak = user.current_streak

        new_achievements = achievement_service.check_and_award(
            db, user=user, progress_row=progress, scenario=scenario, time_taken=time_taken
        )

    return {
        "passed": passed,
        "actual_output": actual,
        "expected_output": expected,
        "execution_time": exec_time,
        "attempts_count": progress.attempts_count,
        "hints_used": getattr(progress, 'hints_used', hints_used),
        "time_taken": progress.time_taken,
        "score": progress.score,
        "score_breakdown": score_breakdown(
            passed=passed,
            time_taken=progress.time_taken,
            time_limit=scenario.time_limit,
            hints_used=progress.hints_used,
            attempts_count=progress.attempts_count,
        ) if passed else None,
        "explanation": scenario.explanation if passed else None,
        "test_case_results": test_case_results,
        "new_achievements": new_achievements,
        "xp_gained": xp_gained if passed else 0,
        "streak": streak,
    }, None


# ── User progress stats ───────────────────────────────────────────────────────

def get_user_stats(db: Session, user_id: int) -> dict:
    """Return aggregate progress statistics for a user."""
    rows = (
        db.query(UserProgress)
        .filter(UserProgress.user_id == user_id)
        .all()
    )

    total_attempts = len(rows)
    correct_rows = [r for r in rows if r.is_correct]
    correct_count = len(correct_rows)
    accuracy = round(correct_count / total_attempts * 100, 1) if total_attempts else 0.0
    solved_ids = [r.scenario_id for r in correct_rows]

    # Batch-load all scenarios by mode to avoid per-mode queries
    all_scenarios = (
        db.query(Scenario)
        .filter(Scenario.is_active.is_(True))
        .all()
    )
    scenarios_by_mode = {}
    for mode in ScenarioMode:
        scenarios_by_mode[mode] = [s.id for s in all_scenarios if s.mode == mode]

    # Per-mode solved counts
    mode_stats = {}
    for mode in ScenarioMode:
        scenario_ids_in_mode = scenarios_by_mode[mode]
        solved_in_mode = sum(1 for r in correct_rows if r.scenario_id in scenario_ids_in_mode)
        total_in_mode = len(scenario_ids_in_mode)
        mode_stats[mode.value] = {"solved": solved_in_mode, "total": total_in_mode}

    return {
        "total_attempts": total_attempts,
        "correct_count": correct_count,
        "accuracy_rate": accuracy,
        "scenarios_solved": solved_ids,
        "mode_stats": mode_stats,
    }


def get_practice_stats(db: Session, user_id: int) -> dict:
    """Detailed practice analytics: avg solve time, per-type success rates, per-mode avg times."""
    records = (
        db.query(UserProgress, Scenario)
        .join(Scenario, UserProgress.scenario_id == Scenario.id)
        .filter(UserProgress.user_id == user_id)
        .all()
    )

    type_stats: dict = {}
    mode_times: dict = {}
    all_times: list = []

    for progress, scenario in records:
        stype = getattr(scenario, 'scenario_type', None) or 'debugging'
        if stype not in type_stats:
            type_stats[stype] = {'attempts': 0, 'solved': 0}
        type_stats[stype]['attempts'] += progress.attempts_count
        if progress.is_correct:
            type_stats[stype]['solved'] += 1

        mode_key = scenario.mode.value if hasattr(scenario.mode, 'value') else str(scenario.mode)
        if mode_key not in mode_times:
            mode_times[mode_key] = []
        t = getattr(progress, 'time_taken', None)
        if progress.is_correct and t is not None:
            mode_times[mode_key].append(t)
            all_times.append(t)

    for stype in type_stats:
        s = type_stats[stype]
        s['success_rate'] = round(s['solved'] / s['attempts'] * 100, 1) if s['attempts'] else 0.0

    mode_avg_times = {
        mode: (round(sum(times) / len(times), 1) if times else None)
        for mode, times in mode_times.items()
    }

    avg_solve_time = round(sum(all_times) / len(all_times), 1) if all_times else None

    return {
        'avg_solve_time': avg_solve_time,
        'type_stats': type_stats,
        'mode_avg_times': mode_avg_times,
    }


# ── Leaderboard ───────────────────────────────────────────────────────────────

def get_leaderboard(db: Session, limit: int = 20) -> list:
    """Top users ranked by total score across all correctly-solved scenarios."""
    rows = (
        db.query(
            UserProgress.user_id,
            func.sum(UserProgress.score).label("total_score"),
            func.count(UserProgress.id).label("simulations_completed"),
            func.avg(UserProgress.time_taken).label("average_time"),
        )
        .filter(UserProgress.is_correct.is_(True), UserProgress.score.isnot(None))
        .group_by(UserProgress.user_id)
        .order_by(func.sum(UserProgress.score).desc())
        .limit(limit)
        .all()
    )
    
    # Batch-load users to avoid N+1 queries
    user_ids = [row.user_id for row in rows]
    users = (
        db.query(User)
        .filter(User.id.in_(user_ids))
        .all()
    ) if user_ids else []
    user_map = {u.id: u for u in users}
    
    result = []
    for i, row in enumerate(rows, 1):
        user = user_map.get(row.user_id)
        result.append({
            "rank": i,
            "user_id": row.user_id,
            "username": user.username if user else "Unknown",
            "total_score": round(row.total_score or 0, 1),
            "simulations_completed": row.simulations_completed,
            "average_time": round(row.average_time, 1) if row.average_time else None,
        })
    return result


# ── Capability report ─────────────────────────────────────────────────────────

def get_capability_report(db: Session, user_id: int) -> dict:
    """Per-user capability analytics: avg score, avg time, best difficulty, trend."""
    records = (
        db.query(UserProgress, Scenario)
        .join(Scenario, UserProgress.scenario_id == Scenario.id)
        .filter(UserProgress.user_id == user_id, UserProgress.is_correct.is_(True))
        .order_by(UserProgress.solved_at)
        .all()
    )

    if not records:
        return {
            "avg_score": None,
            "avg_solve_time": None,
            "difficulty_achieved": None,
            "trend": [],
        }

    scores = [r.UserProgress.score for r in records if r.UserProgress.score is not None]
    times = [r.UserProgress.time_taken for r in records if r.UserProgress.time_taken is not None]
    difficulties = [r.Scenario.difficulty.value for r in records]

    difficulty_order = {"beginner": 1, "intermediate": 2, "advanced": 3}
    top_difficulty = max(difficulties, key=lambda d: difficulty_order.get(d, 0)) if difficulties else None

    trend = [
        {
            "solved_at": r.UserProgress.solved_at.isoformat() if r.UserProgress.solved_at else None,
            "score": r.UserProgress.score,
            "scenario_title": r.Scenario.title,
        }
        for r in records[-10:]
    ]

    return {
        "avg_score": round(sum(scores) / len(scores), 1) if scores else None,
        "avg_solve_time": round(sum(times) / len(times), 1) if times else None,
        "difficulty_achieved": top_difficulty,
        "trend": trend,
    }
