#!/usr/bin/env python
"""
import_projects.py — Bulk-import project challenges from content/project_challenges.json.

Usage:
    cd backend
    python ../import_projects.py
"""

import json
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(SCRIPT_DIR, "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

SOURCE_FILE = os.path.join(SCRIPT_DIR, "content", "project_challenges.json")

DIFFICULTY_MAP = {"beginner": None, "intermediate": None, "advanced": None}


def load_enums():
    from app.models.project import ProjectDifficulty
    DIFFICULTY_MAP["beginner"]     = ProjectDifficulty.beginner
    DIFFICULTY_MAP["intermediate"] = ProjectDifficulty.intermediate
    DIFFICULTY_MAP["advanced"]     = ProjectDifficulty.advanced


def import_projects():
    from app.database import SessionLocal, engine
    from app.models.project import ProjectChallenge, Base

    load_enums()
    Base.metadata.create_all(bind=engine)

    with open(SOURCE_FILE, encoding="utf-8") as f:
        projects = json.load(f)

    added = updated = skipped = 0

    with SessionLocal() as db:
        for p in projects:
            difficulty = DIFFICULTY_MAP.get(p.get("difficulty", "beginner"))
            if difficulty is None:
                print(f"[WARN] Unknown difficulty '{p.get('difficulty')}' for '{p['title']}', defaulting to beginner")
                difficulty = DIFFICULTY_MAP["beginner"]

            # project_files must be a JSON string
            pf = p.get("project_files", "{}")
            if isinstance(pf, dict):
                pf = json.dumps(pf)

            # skill_tags / bug_hints must be JSON strings (lists)
            skill_tags = p.get("skill_tags", "[]")
            if isinstance(skill_tags, list):
                skill_tags = json.dumps(skill_tags)

            bug_hints = p.get("bug_hints", "[]")
            if isinstance(bug_hints, list):
                bug_hints = json.dumps(bug_hints)

            existing = (
                db.query(ProjectChallenge)
                .filter(ProjectChallenge.title == p["title"])
                .first()
            )

            if existing:
                existing.description    = p.get("description", "")
                existing.difficulty     = difficulty
                existing.project_files  = pf
                existing.entry_file     = p.get("entry_file", "main.py")
                existing.expected_output = p.get("expected_output", "")
                existing.explanation    = p.get("explanation")
                existing.hint           = p.get("hint")
                existing.bug_hints      = bug_hints
                existing.skill_tags     = skill_tags
                existing.language       = p.get("language", "python")
                existing.order_index    = p.get("order_index", 0)
                existing.time_limit     = p.get("time_limit")
                existing.is_active      = p.get("is_active", True)
                updated += 1
            else:
                obj = ProjectChallenge(
                    title           = p["title"],
                    description     = p.get("description", ""),
                    difficulty      = difficulty,
                    project_files   = pf,
                    entry_file      = p.get("entry_file", "main.py"),
                    expected_output = p.get("expected_output", ""),
                    explanation     = p.get("explanation"),
                    hint            = p.get("hint"),
                    bug_hints       = bug_hints,
                    skill_tags      = skill_tags,
                    language        = p.get("language", "python"),
                    order_index     = p.get("order_index", 0),
                    time_limit      = p.get("time_limit"),
                    is_active       = p.get("is_active", True),
                )
                db.add(obj)
                added += 1

        db.commit()

    print(f"\nDone: {added} added, {updated} updated, {skipped} skipped.")


if __name__ == "__main__":
    import_projects()
