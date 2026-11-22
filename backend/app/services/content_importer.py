"""
Content import service for VORTRIQ.
Handles importing scenarios and challenges from JSON files.
"""

import json
from pathlib import Path
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.scenario import Scenario, ScenarioMode, DifficultyLevel


# Map JSON difficulty levels to database enum
DIFFICULTY_MAP = {
    "easy": DifficultyLevel.beginner,
    "beginner": DifficultyLevel.beginner,
    "intermediate": DifficultyLevel.intermediate,
    "medium": DifficultyLevel.intermediate,
    "hard": DifficultyLevel.advanced,
    "advanced": DifficultyLevel.advanced,
}

MODE_MAP = {
    "learning": ScenarioMode.learning,
    "practice": ScenarioMode.practice,
    "challenge": ScenarioMode.challenge,
}


class ContentImporter:
    """Service for importing scenarios from JSON files."""

    def __init__(self, content_dir: Path = None):
        """Initialize importer with content directory path."""
        self.content_dir = content_dir or Path(__file__).parent.parent.parent / "content"

    def import_questions_from_file(
        self,
        db: Session,
        file_path: Path,
        mode: ScenarioMode = None,
        skip_existing: bool = True,
    ) -> Dict[str, Any]:
        """Import scenarios from a JSON file.
        
        Args:
            db: SQLAlchemy session
            file_path: Path to JSON file to import
            mode: Override mode for all imported scenarios (optional)
            skip_existing: Skip scenarios with duplicate titles
        
        Returns:
            Dictionary with import statistics {total, imported, skipped, errors}
        """
        if not file_path.exists():
            raise FileNotFoundError(f"File not found: {file_path}")

        try:
            with open(file_path, "r", encoding="utf-8") as f:
                data = json.load(f)
        except json.JSONDecodeError as e:
            return {"error": f"Invalid JSON: {e}", "total": 0, "imported": 0}

        if not isinstance(data, list):
            return {"error": "JSON must be an array of scenario objects", "total": 0, "imported": 0}

        stats = {"total": len(data), "imported": 0, "skipped": 0, "errors": 0}

        for idx, item in enumerate(data, 1):
            try:
                scenario = self._json_to_scenario(db, item, mode, skip_existing)
                if scenario is not None:
                    db.add(scenario)
                    stats["imported"] += 1
                else:
                    stats["skipped"] += 1
            except Exception as e:
                stats["errors"] += 1
                print(f"Error importing item {idx}: {e}")

        try:
            db.commit()
        except Exception as e:
            db.rollback()
            stats["commit_error"] = str(e)

        return stats

    def _json_to_scenario(
        self,
        db: Session,
        data: Dict[str, Any],
        mode_override: Optional[ScenarioMode] = None,
        skip_existing: bool = True,
    ) -> Optional[Scenario]:
        """Convert JSON object to Scenario model.
        
        Returns None if scenario already exists and skip_existing=True.
        """
        title = data.get("title", "").strip()
        if not title:
            raise ValueError("Scenario must have a title")

        # Check for duplicates
        if skip_existing:
            existing = db.query(Scenario).filter(Scenario.title == title).first()
            if existing:
                return None

        # Get mode
        mode_str = data.get("mode", "practice").lower()
        mode = mode_override or MODE_MAP.get(mode_str, ScenarioMode.practice)

        # Get difficulty
        difficulty_str = data.get("difficulty", "beginner").lower()
        difficulty = DIFFICULTY_MAP.get(difficulty_str, DifficultyLevel.beginner)

        # Extract fields with defaults
        description = data.get("description", "")
        buggy_code = data.get("starter_code", data.get("buggy_code", ""))
        expected_output = data.get("expected_output", "")
        hint = data.get("hint", "")
        
        # If hints is a list, join them
        hints = data.get("hints", [])
        if isinstance(hints, list) and hints:
            hint = "\n".join(hints)

        explanation = data.get("explanation", "")
        bug_type = data.get("bug_type", data.get("category", "logic"))
        scenario_type = data.get("scenario_type", "debugging")
        time_limit = data.get("time_limit")
        language = data.get("language", "python")

        # Get order index (next in mode)
        max_order = db.query(func.max(Scenario.order_index)).filter(
            Scenario.mode == mode
        ).scalar() or 0
        order_index = max_order + 1

        return Scenario(
            title=title,
            description=description,
            buggy_code=buggy_code,
            expected_output=expected_output,
            hint=hint,
            explanation=explanation,
            bug_type=bug_type,
            scenario_type=scenario_type,
            time_limit=time_limit,
            mode=mode,
            difficulty=difficulty,
            order_index=order_index,
            is_active=True,
            language=language,
        )

    def import_all_from_directory(self, db: Session) -> Dict[str, Any]:
        """Import all JSON files from content directory.
        
        Returns:
            Dictionary with results for each file
        """
        results = {}
        
        if not self.content_dir.exists():
            return {"error": f"Content directory not found: {self.content_dir}"}

        json_files = sorted(self.content_dir.glob("*.json"))
        
        for file_path in json_files:
            # Infer mode from filename
            mode = None
            if "learning" in file_path.name.lower():
                mode = ScenarioMode.learning
            elif "challenge" in file_path.name.lower():
                mode = ScenarioMode.challenge
            elif "practice" in file_path.name.lower():
                mode = ScenarioMode.practice

            results[file_path.name] = self.import_questions_from_file(db, file_path, mode)

        return results

    def get_import_summary(self, db: Session) -> Dict[str, int]:
        """Get count of scenarios by mode and difficulty."""
        stats = {}
        
        for mode in ScenarioMode:
            mode_count = db.query(func.count(Scenario.id)).filter(
                Scenario.mode == mode, Scenario.is_active.is_(True)
            ).scalar()
            stats[f"{mode.value}_total"] = mode_count

            for difficulty in DifficultyLevel:
                diff_count = db.query(func.count(Scenario.id)).filter(
                    Scenario.mode == mode,
                    Scenario.difficulty == difficulty,
                    Scenario.is_active.is_(True),
                ).scalar()
                stats[f"{mode.value}_{difficulty.value}"] = diff_count

        return stats


def get_content_importer(content_dir: Path = None) -> ContentImporter:
    """Factory function to get ContentImporter instance."""
    return ContentImporter(content_dir)
