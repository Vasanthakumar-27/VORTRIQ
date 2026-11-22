#!/usr/bin/env python
"""
import_questions.py — Import scenario questions from JSON files into the database.

Usage:
    cd backend
    python ../import_questions.py

Expected JSON format (array of objects):
[
  {
    "title": "Divide by Zero",
    "description": "Fix the function that crashes.",
    "buggy_code": "def f(): return 1/0",
    "expected_output": "0.5",
    "hint": "Optional hint text",
    "explanation": "Optional explanation",
    "bug_type": "ZeroDivisionError",
    "mode": "learning",          // learning | practice | challenge
    "difficulty": "beginner",    // beginner | intermediate | advanced
    "order_index": 1,
    "scenario_type": null,       // optional: debugging | optimization | bug_fix
    "time_limit": null           // optional: seconds (null = no limit)
  }
]
"""

import json
import os
import sys

# Allow running from the repo root: add backend/ to path
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(SCRIPT_DIR, "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

FILES = {
    "learning":  os.path.join(SCRIPT_DIR, "content", "learning_questions.json"),
    "practice":  os.path.join(SCRIPT_DIR, "content", "practice_questions.json"),
    "challenge": os.path.join(SCRIPT_DIR, "content", "challenge_questions.json"),
    "medium_advanced": os.path.join(SCRIPT_DIR, "content", "medium_advanced_questions.json"),
    "engineering_challenges": os.path.join(SCRIPT_DIR, "content", "engineering_challenges.json"),
    "medium_engineering_challenges": os.path.join(SCRIPT_DIR, "content", "medium_engineering_challenges.json"),
}

MODE_MAP        = {"learning": None, "practice": None, "challenge": None, "medium_advanced": None, "engineering_challenges": None, "medium_engineering_challenges": None}  # filled below
DIFFICULTY_MAP  = {
    "beginner": None, "intermediate": None, "advanced": None,
    # aliases used by challenge_questions.json
    "easy": None, "medium": None, "hard": None,
}


def load_enums():
    """Import ORM enums after path is set up."""
    from app.models.scenario import ScenarioMode, DifficultyLevel
    MODE_MAP["learning"]      = ScenarioMode.learning
    MODE_MAP["practice"]      = ScenarioMode.practice
    MODE_MAP["challenge"]     = ScenarioMode.challenge
    MODE_MAP["medium_advanced"] = ScenarioMode.challenge  # medium/advanced → challenge mode
    MODE_MAP["engineering_challenges"] = ScenarioMode.challenge
    MODE_MAP["medium_engineering_challenges"] = ScenarioMode.challenge
    DIFFICULTY_MAP["beginner"]      = DifficultyLevel.beginner
    DIFFICULTY_MAP["intermediate"]  = DifficultyLevel.intermediate
    DIFFICULTY_MAP["advanced"]      = DifficultyLevel.advanced
    # aliases
    DIFFICULTY_MAP["easy"]   = DifficultyLevel.beginner
    DIFFICULTY_MAP["medium"] = DifficultyLevel.intermediate
    DIFFICULTY_MAP["hard"]   = DifficultyLevel.advanced


def import_questions():
    from app.database import SessionLocal, engine
    from app.models.scenario import Scenario, Base
    from app.services.scenario import invalidate_scenario_cache

    load_enums()
    Base.metadata.create_all(bind=engine)

    all_questions = []
    for mode_key, filepath in FILES.items():
        if not os.path.exists(filepath):
            print(f"[SKIP] File not found: {filepath}")
            continue
        with open(filepath, "r", encoding="utf-8-sig") as f:
            questions = json.load(f)
        print(f"[INFO] Loaded {len(questions)} questions from {os.path.basename(filepath)}")
        for q in questions:
            q.setdefault("mode", mode_key)
            all_questions.append(q)

    if not all_questions:
        print("No questions found. Create JSON files in the content/ directory first.")
        return

    db = SessionLocal()
    added = updated = skipped = 0
    try:
        for q in all_questions:
            mode_str = q.get("mode", "learning")
            diff_str = q.get("difficulty", "beginner")

            if mode_str not in MODE_MAP or MODE_MAP[mode_str] is None:
                print(f"[WARN] Unknown mode '{mode_str}' for '{q.get('title')}' — skipping")
                skipped += 1
                continue
            if diff_str not in DIFFICULTY_MAP or DIFFICULTY_MAP[diff_str] is None:
                print(f"[WARN] Unknown difficulty '{diff_str}' for '{q.get('title')}' — skipping")
                skipped += 1
                continue

            existing = db.query(Scenario).filter(Scenario.title == q["title"]).first()
            if existing:
                # Update fields in case the JSON was edited
                existing.description    = q.get("description", existing.description)
                existing.buggy_code     = q.get("buggy_code") or q.get("starter_code", existing.buggy_code)
                existing.expected_output = q.get("expected_output", existing.expected_output)
                existing.hint           = q.get("hint", existing.hint)
                existing.explanation    = q.get("explanation", existing.explanation)
                existing.bug_type       = q.get("bug_type", existing.bug_type)
                existing.order_index    = q.get("order_index", existing.order_index)
                existing.scenario_type  = q.get("scenario_type", existing.scenario_type)
                existing.time_limit     = q.get("time_limit", existing.time_limit)
                existing.difficulty     = DIFFICULTY_MAP[diff_str]
                existing.mode           = MODE_MAP[mode_str]
                updated += 1
            else:
                db.add(Scenario(
                    title           = q["title"],
                    description     = q.get("description", ""),
                    buggy_code      = q.get("buggy_code") or q.get("starter_code", ""),
                    expected_output = q.get("expected_output", ""),
                    hint            = q.get("hint"),
                    explanation     = q.get("explanation"),
                    bug_type        = q.get("bug_type", "unknown"),
                    mode            = MODE_MAP[mode_str],
                    difficulty      = DIFFICULTY_MAP[diff_str],
                    order_index     = q.get("order_index", 99),
                    scenario_type   = q.get("scenario_type"),
                    time_limit      = q.get("time_limit"),
                    is_active       = True,
                ))
                added += 1

        db.commit()
        invalidate_scenario_cache()
        print(f"\nDone: {added} added, {updated} updated, {skipped} skipped.")
    except Exception as e:
        db.rollback()
        print(f"\n[ERROR] Import failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    import_questions()
