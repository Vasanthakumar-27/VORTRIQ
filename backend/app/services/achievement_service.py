"""
Achievement Service — seed, check, and award achievements.
"""

from datetime import datetime
from typing import List
from sqlalchemy.orm import Session

from app.models.achievement import Achievement, UserAchievement
from app.models.user import User
from app.models.scenario import UserProgress, Scenario, ScenarioMode, DifficultyLevel


# ── Default achievement catalogue ─────────────────────────────────────────────

ACHIEVEMENT_CATALOGUE = [
    {
        "key": "first_solve",
        "name": "First Blood",
        "description": "Solved your very first scenario.",
        "icon": "🎯",
        "xp_reward": 50,
        "category": "milestone",
    },
    {
        "key": "streak_3",
        "name": "On a Roll",
        "description": "Maintained a 3-day activity streak.",
        "icon": "🔥",
        "xp_reward": 100,
        "category": "streak",
    },
    {
        "key": "streak_7",
        "name": "Week Warrior",
        "description": "Maintained a 7-day activity streak.",
        "icon": "🏆",
        "xp_reward": 250,
        "category": "streak",
    },
    {
        "key": "solve_10",
        "name": "Debugger",
        "description": "Solved 10 scenarios.",
        "icon": "🐛",
        "xp_reward": 150,
        "category": "milestone",
    },
    {
        "key": "solve_25",
        "name": "Bug Slayer",
        "description": "Solved 25 scenarios.",
        "icon": "⚔️",
        "xp_reward": 300,
        "category": "milestone",
    },
    {
        "key": "accuracy_80",
        "name": "Sharp Eye",
        "description": "Achieved 80%+ accuracy over 10 or more attempts.",
        "icon": "🎯",
        "xp_reward": 150,
        "category": "skill",
    },
    {
        "key": "challenge_first",
        "name": "Challenger",
        "description": "Solved your first timed challenge.",
        "icon": "⚡",
        "xp_reward": 100,
        "category": "milestone",
    },
    {
        "key": "no_hints_5",
        "name": "Pure Logic",
        "description": "Solved 5 scenarios without using any hints.",
        "icon": "💡",
        "xp_reward": 150,
        "category": "skill",
    },
    {
        "key": "speed_demon",
        "name": "Speed Demon",
        "description": "Solved a timed challenge using less than 30% of the allowed time.",
        "icon": "⚡",
        "xp_reward": 200,
        "category": "skill",
    },
    {
        "key": "all_learning",
        "name": "Graduate",
        "description": "Completed all scenarios in Learning Mode.",
        "icon": "📚",
        "xp_reward": 200,
        "category": "completion",
    },
    {
        "key": "night_owl",
        "name": "Night Owl",
        "description": "Submitted a solution after midnight (server time).",
        "icon": "🦉",
        "xp_reward": 50,
        "category": "fun",
    },
    {
        "key": "comeback",
        "name": "Comeback Kid",
        "description": "Solved a scenario on the 5th or later attempt.",
        "icon": "💪",
        "xp_reward": 75,
        "category": "skill",
    },
]


def seed_achievements(db: Session) -> None:
    """Insert default achievements if they don't exist yet."""
    for entry in ACHIEVEMENT_CATALOGUE:
        existing = db.query(Achievement).filter(Achievement.key == entry["key"]).first()
        if not existing:
            db.add(Achievement(**entry))
    db.commit()


def _has_achievement(db: Session, user_id: int, key: str) -> bool:
    return (
        db.query(UserAchievement)
        .filter(UserAchievement.user_id == user_id, UserAchievement.achievement_key == key)
        .first()
    ) is not None


def _award(db: Session, user: User, key: str) -> dict | None:
    """Award an achievement if not already earned. Returns achievement info dict or None."""
    if _has_achievement(db, user.id, key):
        return None
    achievement = db.query(Achievement).filter(Achievement.key == key).first()
    if not achievement:
        return None
    ua = UserAchievement(user_id=user.id, achievement_key=key, earned_at=datetime.utcnow())
    db.add(ua)
    # Award XP for the achievement
    user.total_xp = (user.total_xp or 0) + achievement.xp_reward
    db.commit()
    return {
        "key": achievement.key,
        "name": achievement.name,
        "description": achievement.description,
        "icon": achievement.icon,
        "xp_reward": achievement.xp_reward,
    }


def check_and_award(
    db: Session,
    user: User,
    progress_row,     # UserProgress
    scenario,         # Scenario
    time_taken: float | None = None,
) -> List[dict]:
    """
    Evaluate all achievement conditions for a completed submission.
    Returns list of newly-earned achievement dicts (may be empty).
    """
    newly_earned = []

    all_progress = db.query(UserProgress).filter(
        UserProgress.user_id == user.id, UserProgress.is_correct.is_(True)
    ).all()
    total_solved = len(all_progress)
    total_attempts = db.query(UserProgress).filter(UserProgress.user_id == user.id).count()
    accuracy = round(total_solved / total_attempts * 100, 1) if total_attempts else 0.0

    # 1. First solve
    if total_solved == 1:
        r = _award(db, user, "first_solve")
        if r:
            newly_earned.append(r)

    # 2. Streak milestones
    if (user.current_streak or 0) >= 3:
        r = _award(db, user, "streak_3")
        if r:
            newly_earned.append(r)
    if (user.current_streak or 0) >= 7:
        r = _award(db, user, "streak_7")
        if r:
            newly_earned.append(r)

    # 3. Solve count milestones
    if total_solved >= 10:
        r = _award(db, user, "solve_10")
        if r:
            newly_earned.append(r)
    if total_solved >= 25:
        r = _award(db, user, "solve_25")
        if r:
            newly_earned.append(r)

    # 4. Accuracy milestone
    if total_attempts >= 10 and accuracy >= 80.0:
        r = _award(db, user, "accuracy_80")
        if r:
            newly_earned.append(r)

    # 5. First challenge solve
    if scenario.mode == ScenarioMode.challenge:
        challenge_solves = [p for p in all_progress if _scenario_mode(db, p.scenario_id) == "challenge"]
        if len(challenge_solves) == 1:
            r = _award(db, user, "challenge_first")
            if r:
                newly_earned.append(r)

    # 6. No-hints: 5 scenarios solved with 0 hints
    no_hint_solves = [p for p in all_progress if (p.hints_used or 0) == 0]
    if len(no_hint_solves) >= 5:
        r = _award(db, user, "no_hints_5")
        if r:
            newly_earned.append(r)

    # 7. Speed demon: < 30% of time limit used
    if scenario.time_limit and time_taken and time_taken < scenario.time_limit * 0.30:
        r = _award(db, user, "speed_demon")
        if r:
            newly_earned.append(r)

    # 8. All learning scenarios completed
    learning_scenarios = db.query(Scenario).filter(
        Scenario.mode == ScenarioMode.learning, Scenario.is_active.is_(True)
    ).all()
    if learning_scenarios:
        learning_solved_ids = {p.scenario_id for p in all_progress}
        if all(s.id in learning_solved_ids for s in learning_scenarios):
            r = _award(db, user, "all_learning")
            if r:
                newly_earned.append(r)

    # 9. Night owl: submitted after midnight UTC
    if datetime.utcnow().hour == 0:
        r = _award(db, user, "night_owl")
        if r:
            newly_earned.append(r)

    # 10. Comeback kid: solved on attempt 5+
    if (progress_row.attempts_count or 0) >= 5:
        r = _award(db, user, "comeback")
        if r:
            newly_earned.append(r)

    return newly_earned


def _scenario_mode(db: Session, scenario_id: int) -> str | None:
    s = db.query(Scenario).filter(Scenario.id == scenario_id).first()
    if s:
        return s.mode.value if hasattr(s.mode, 'value') else str(s.mode)
    return None


def get_all_achievements(db: Session, user_id: int) -> dict:
    """Return all achievements with earned status for a user."""
    all_achievements = db.query(Achievement).all()
    earned = {
        ua.achievement_key: ua.earned_at
        for ua in db.query(UserAchievement).filter(UserAchievement.user_id == user_id).all()
    }
    result = []
    total_xp = 0
    for a in all_achievements:
        ea = earned.get(a.key)
        if ea:
            total_xp += a.xp_reward
        result.append({
            "key": a.key,
            "name": a.name,
            "description": a.description,
            "icon": a.icon,
            "xp_reward": a.xp_reward,
            "category": a.category,
            "earned": ea is not None,
            "earned_at": ea,
        })
    return {
        "achievements": result,
        "earned_count": len(earned),
        "total_count": len(all_achievements),
        "total_xp_from_achievements": total_xp,
    }
