#!/usr/bin/env python
"""
seed_learning_paths.py — Create predefined learning paths from imported scenarios.

Usage:
    cd backend
    python ../seed_learning_paths.py
"""

import os
import sys
from datetime import datetime

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(SCRIPT_DIR, "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)


def seed_learning_paths():
    """Create learning paths and associate scenarios."""
    from app.database import SessionLocal, engine
    from app.models.learning_path import LearningPath, PathDifficulty, Base, learning_path_scenarios
    from app.models.scenario import Scenario, ScenarioMode, DifficultyLevel
    
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    try:
        # Check if paths already exist
        existing = db.query(LearningPath).count()
        if existing > 0:
            print(f"✓ Learning paths already seeded ({existing} paths found)")
            return
        
        # Define learning path structure
        paths_data = [
            {
                "title": "Python Fundamentals",
                "description": "Master Python basics: syntax, data types, control flow, and functions.",
                "difficulty": PathDifficulty.beginner,
                "estimated_hours": 5,
                "target_skills": ["Python", "Syntax", "Data Types", "Functions"],
                "color": "#10B981",
            },
            {
                "title": "Debugging Techniques",
                "description": "Learn systematic debugging approaches for identifying and fixing bugs.",
                "difficulty": PathDifficulty.beginner,
                "estimated_hours": 4,
                "target_skills": ["Debugging", "Error Handling", "Testing"],
                "color": "#3B82F6",
            },
            {
                "title": "Intermediate Python",
                "description": "Build on fundamentals with OOP, iterators, and advanced data structures.",
                "difficulty": PathDifficulty.intermediate,
                "estimated_hours": 8,
                "target_skills": ["OOP", "List Comprehensions", "Decorators", "Generators"],
                "color": "#F59E0B",
                "prerequisites": [1],  # After Fundamentals
            },
            {
                "title": "Code Optimization",
                "description": "Write efficient, performant Python code with optimization techniques.",
                "difficulty": PathDifficulty.intermediate,
                "estimated_hours": 6,
                "target_skills": ["Performance", "Algorithms", "Caching", "Profiling"],
                "color": "#8B5CF6",
            },
            {
                "title": "Advanced Python Engineering",
                "description": "Professional-grade patterns, concurrency, and production practices.",
                "difficulty": PathDifficulty.advanced,
                "estimated_hours": 12,
                "target_skills": ["Concurrency", "Async/Await", "Design Patterns", "Architecture"],
                "color": "#EF4444",
                "prerequisites": [2, 3],  # After Intermediate + Optimization
            },
        ]
        
        # Create paths
        for path_data in paths_data:
            path = LearningPath(
                title=path_data["title"],
                description=path_data["description"],
                difficulty=path_data["difficulty"],
                estimated_hours=path_data.get("estimated_hours"),
                target_skills=str(path_data.get("target_skills", [])),
                prerequisites=str(path_data.get("prerequisites", [])),
                color=path_data["color"],
                is_active=True,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
            )
            db.add(path)
        
        db.flush()  # Get IDs assigned
        
        # Associate scenarios with paths
        paths = db.query(LearningPath).all()
        
        # Path 1: Python Fundamentals — beginner learning mode
        if paths and len(paths) > 0:
            fundamentals = db.query(Scenario).filter(
                Scenario.mode == ScenarioMode.learning,
                Scenario.difficulty == DifficultyLevel.beginner,
            ).order_by(Scenario.order_index).limit(15).all()
            
            for idx, scenario in enumerate(fundamentals):
                # Use raw insert to control sequence_order
                stmt = learning_path_scenarios.insert().values(
                    learning_path_id=paths[0].id,
                    scenario_id=scenario.id,
                    sequence_order=idx,
                )
                db.execute(stmt)
        
        # Path 2: Debugging Techniques — mix of learning + practice
        if paths and len(paths) > 1:
            debug_scenarios = db.query(Scenario).filter(
                Scenario.mode.in_([ScenarioMode.learning, ScenarioMode.practice]),
                Scenario.difficulty == DifficultyLevel.beginner,
            ).order_by(Scenario.order_index).limit(12).all()
            
            for idx, scenario in enumerate(debug_scenarios):
                stmt = learning_path_scenarios.insert().values(
                    learning_path_id=paths[1].id,
                    scenario_id=scenario.id,
                    sequence_order=idx,
                )
                db.execute(stmt)
        
        # Path 3: Intermediate Python — practice + challenge
        if paths and len(paths) > 2:
            intermediate_scenarios = db.query(Scenario).filter(
                Scenario.mode.in_([ScenarioMode.practice, ScenarioMode.challenge]),
                Scenario.difficulty == DifficultyLevel.intermediate,
            ).order_by(Scenario.order_index).limit(20).all()
            
            for idx, scenario in enumerate(intermediate_scenarios):
                stmt = learning_path_scenarios.insert().values(
                    learning_path_id=paths[2].id,
                    scenario_id=scenario.id,
                    sequence_order=idx,
                )
                db.execute(stmt)
        
        # Path 4: Code Optimization — challenge scenarios
        if paths and len(paths) > 3:
            optimization_scenarios = db.query(Scenario).filter(
                Scenario.mode == ScenarioMode.challenge,
                Scenario.difficulty.in_([DifficultyLevel.intermediate, DifficultyLevel.advanced]),
            ).order_by(Scenario.order_index).limit(15).all()
            
            for idx, scenario in enumerate(optimization_scenarios):
                stmt = learning_path_scenarios.insert().values(
                    learning_path_id=paths[3].id,
                    scenario_id=scenario.id,
                    sequence_order=idx,
                )
                db.execute(stmt)
        
        # Path 5: Advanced Engineering — advanced challenge scenarios
        if paths and len(paths) > 4:
            advanced_scenarios = db.query(Scenario).filter(
                Scenario.mode == ScenarioMode.challenge,
                Scenario.difficulty == DifficultyLevel.advanced,
            ).order_by(Scenario.order_index).limit(20).all()
            
            for idx, scenario in enumerate(advanced_scenarios):
                stmt = learning_path_scenarios.insert().values(
                    learning_path_id=paths[4].id,
                    scenario_id=scenario.id,
                    sequence_order=idx,
                )
                db.execute(stmt)
        
        db.commit()
        print(f"✓ Created {len(paths_data)} learning paths")
        for path in paths:
            print(f"  • {path.title} ({len(path.scenarios)} scenarios)")
        
    except Exception as e:
        db.rollback()
        print(f"✗ Error seeding learning paths: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_learning_paths()
