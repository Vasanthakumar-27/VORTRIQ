"""
Scenario import service — handles importing scenarios from JSON data.
Used by both CLI (import_questions.py) and API (admin endpoint).
"""

import json
from typing import Dict, Tuple, List, Optional
from sqlalchemy.orm import Session

from app.models.scenario import Scenario, ScenarioMode, DifficultyLevel
from app.services.scenario import invalidate_scenario_cache


# Mode and difficulty mappings
MODE_MAP = {
    "learning": ScenarioMode.learning,
    "practice": ScenarioMode.practice,
    "challenge": ScenarioMode.challenge,
    "medium_advanced": ScenarioMode.challenge,
    "engineering_challenges": ScenarioMode.challenge,
    "medium_engineering_challenges": ScenarioMode.challenge,
}

DIFFICULTY_MAP = {
    "beginner": DifficultyLevel.beginner,
    "intermediate": DifficultyLevel.intermediate,
    "advanced": DifficultyLevel.advanced,
    # aliases
    "easy": DifficultyLevel.beginner,
    "medium": DifficultyLevel.intermediate,
    "hard": DifficultyLevel.advanced,
}


def import_scenarios_from_json(
    json_data: str,
    db: Session,
) -> Tuple[int, int, int, List[str]]:
    """
    Import scenarios from JSON data.
    
    Args:
        json_data: JSON string containing scenario objects
        db: Database session
    
    Returns:
        Tuple of (added_count, updated_count, skipped_count, error_list)
    
    Raises:
        ValueError: If JSON is invalid
    
    Example JSON format:
    [
      {
        "title": "Fix Divide by Zero",
        "description": "Debug this function",
        "buggy_code": "def f(): return 1/0",
        "expected_output": "Should not crash",
        "hint": "Check for zero denominator",
        "explanation": "Use try-except or validate input",
        "bug_type": "ZeroDivisionError",
        "mode": "learning",          // learning | practice | challenge
        "difficulty": "beginner",    // beginner | intermediate | advanced
        "language": "python",        // python | javascript | java | cpp
        "order_index": 1,
        "scenario_type": null,
        "time_limit": null
      }
    ]
    """
    errors = []
    added = updated = skipped = 0
    
    try:
        questions = json.loads(json_data)
    except json.JSONDecodeError as e:
        raise ValueError(f"Invalid JSON: {str(e)}")
    
    if not isinstance(questions, list):
        raise ValueError("JSON must be an array of scenario objects")
    
    for idx, q in enumerate(questions):
        try:
            # Validate required fields
            if not q.get("title"):
                errors.append(f"Row {idx}: Missing 'title'")
                skipped += 1
                continue
            
            # Map mode
            mode_str = q.get("mode", "learning")
            if mode_str not in MODE_MAP:
                errors.append(f"Row {idx} ('{q['title']}'): Unknown mode '{mode_str}'")
                skipped += 1
                continue
            mode = MODE_MAP[mode_str]
            
            # Map difficulty
            diff_str = q.get("difficulty", "beginner")
            if diff_str not in DIFFICULTY_MAP:
                errors.append(f"Row {idx} ('{q['title']}'): Unknown difficulty '{diff_str}'")
                skipped += 1
                continue
            difficulty = DIFFICULTY_MAP[diff_str]
            
            # Check if scenario already exists (by title)
            existing = db.query(Scenario).filter(Scenario.title == q["title"]).first()
            
            if existing:
                # Update existing scenario
                existing.description = q.get("description", existing.description)
                existing.buggy_code = q.get("buggy_code") or q.get("starter_code", existing.buggy_code)
                existing.expected_output = q.get("expected_output", existing.expected_output)
                existing.hint = q.get("hint", existing.hint)
                existing.explanation = q.get("explanation", existing.explanation)
                existing.bug_type = q.get("bug_type", existing.bug_type)
                existing.language = q.get("language", existing.language)
                existing.order_index = q.get("order_index", existing.order_index)
                existing.scenario_type = q.get("scenario_type", existing.scenario_type)
                existing.time_limit = q.get("time_limit", existing.time_limit)
                existing.difficulty = difficulty
                existing.mode = mode
                updated += 1
            else:
                # Create new scenario
                new_scenario = Scenario(
                    title=q["title"],
                    description=q.get("description", ""),
                    buggy_code=q.get("buggy_code") or q.get("starter_code", ""),
                    expected_output=q.get("expected_output", ""),
                    hint=q.get("hint"),
                    explanation=q.get("explanation"),
                    bug_type=q.get("bug_type", "unknown"),
                    language=q.get("language", "python"),
                    mode=mode,
                    difficulty=difficulty,
                    order_index=q.get("order_index", 99),
                    scenario_type=q.get("scenario_type"),
                    time_limit=q.get("time_limit"),
                    is_active=True,
                )
                db.add(new_scenario)
                added += 1
        
        except Exception as e:
            errors.append(f"Row {idx}: {str(e)}")
            skipped += 1
    
    # Commit all changes
    try:
        db.commit()
        # Invalidate cache so new scenarios appear immediately
        invalidate_scenario_cache()
    except Exception as e:
        db.rollback()
        raise ValueError(f"Database error: {str(e)}")
    
    return added, updated, skipped, errors
