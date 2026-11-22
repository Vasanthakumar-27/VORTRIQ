"""
Learning Path Service — Business logic for learning paths
"""

from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime
from app.models.learning_path import LearningPath, PathDifficulty, user_learning_paths, learning_path_scenarios
from app.models.scenario import Scenario
from app.models.user import User
from app.schemas.learning_path import (
    LearningPathCreate,
    LearningPathUpdate,
    LearningPathDetail,
    UserLearningPathProgress,
)


class LearningPathService:
    """Service for managing learning paths."""
    
    @staticmethod
    def create_path(db: Session, path_data: LearningPathCreate) -> LearningPath:
        """Create a new learning path (admin only)."""
        path = LearningPath(
            title=path_data.title,
            description=path_data.description,
            difficulty=path_data.difficulty,
            estimated_hours=path_data.estimated_hours,
            target_skills=str(path_data.target_skills) if path_data.target_skills else None,
            prerequisites=str(path_data.prerequisites) if path_data.prerequisites else None,
            icon_url=path_data.icon_url,
            color=path_data.color or "#3B82F6",
        )
        
        # Add scenarios in order
        for idx, scenario_id in enumerate(path_data.scenario_ids):
            scenario = db.query(Scenario).filter(Scenario.id == scenario_id).first()
            if scenario:
                path.scenarios.append(scenario)
        
        db.add(path)
        db.commit()
        db.refresh(path)
        return path
    
    @staticmethod
    def get_path_by_id(db: Session, path_id: int) -> Optional[LearningPath]:
        """Fetch a learning path by ID."""
        return db.query(LearningPath).filter(LearningPath.id == path_id).first()
    
    @staticmethod
    def list_active_paths(db: Session, difficulty: Optional[str] = None) -> List[LearningPath]:
        """List all active learning paths, optionally filtered by difficulty."""
        query = db.query(LearningPath).filter(LearningPath.is_active == True)
        if difficulty:
            query = query.filter(LearningPath.difficulty == difficulty)
        return query.order_by(LearningPath.order_index).all()
    
    @staticmethod
    def update_path(db: Session, path_id: int, update_data: LearningPathUpdate) -> Optional[LearningPath]:
        """Update a learning path."""
        path = db.query(LearningPath).filter(LearningPath.id == path_id).first()
        if not path:
            return None
        
        update_dict = update_data.model_dump(exclude_unset=True)
        
        # Convert lists to JSON strings for storage
        if "target_skills" in update_dict:
            update_dict["target_skills"] = str(update_dict["target_skills"]) if update_dict["target_skills"] else None
        if "prerequisites" in update_dict:
            update_dict["prerequisites"] = str(update_dict["prerequisites"]) if update_dict["prerequisites"] else None
        
        for field, value in update_dict.items():
            setattr(path, field, value)
        
        path.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(path)
        return path
    
    @staticmethod
    def enroll_user(db: Session, user_id: int, path_id: int) -> bool:
        """Enroll a user in a learning path."""
        # Check if already enrolled
        existing = db.query(user_learning_paths).filter(
            user_learning_paths.c.user_id == user_id,
            user_learning_paths.c.learning_path_id == path_id,
        ).first()
        
        if existing:
            return True  # Already enrolled
        
        path = db.query(LearningPath).filter(LearningPath.id == path_id).first()
        user = db.query(User).filter(User.id == user_id).first()
        
        if not path or not user:
            return False
        
        # Add enrollment record
        stmt = user_learning_paths.insert().values(
            user_id=user_id,
            learning_path_id=path_id,
            enrolled_at=datetime.utcnow(),
            progress_percent=0,
        )
        db.execute(stmt)
        db.commit()
        return True
    
    @staticmethod
    def get_user_enrolled_paths(db: Session, user_id: int) -> List[UserLearningPathProgress]:
        """Get all learning paths a user is enrolled in."""
        results = db.query(
            LearningPath.id,
            LearningPath.title,
            user_learning_paths.c.enrolled_at,
            user_learning_paths.c.completed_at,
            user_learning_paths.c.progress_percent,
        ).join(
            user_learning_paths,
            LearningPath.id == user_learning_paths.c.learning_path_id,
        ).filter(user_learning_paths.c.user_id == user_id).all()
        
        paths = []
        for row in results:
            path = db.query(LearningPath).filter(LearningPath.id == row[0]).first()
            path_progress = UserLearningPathProgress(
                path_id=row[0],
                path_title=row[1],
                enrolled_at=row[2],
                completed_at=row[3],
                progress_percent=row[4],
                total_scenarios=len(path.scenarios) if path else 0,
                completed_scenarios=int(row[4] * len(path.scenarios) / 100) if path else 0,
            )
            paths.append(path_progress)
        
        return paths
    
    @staticmethod
    def update_path_progress(
        db: Session,
        user_id: int,
        path_id: int,
        progress_percent: int,
    ) -> bool:
        """Update user's progress in a learning path."""
        stmt = user_learning_paths.update().where(
            (user_learning_paths.c.user_id == user_id) &
            (user_learning_paths.c.learning_path_id == path_id)
        ).values(progress_percent=progress_percent)
        
        result = db.execute(stmt)
        
        # If completed, set completion time
        if progress_percent >= 100:
            stmt2 = user_learning_paths.update().where(
                (user_learning_paths.c.user_id == user_id) &
                (user_learning_paths.c.learning_path_id == path_id)
            ).values(completed_at=datetime.utcnow())
            db.execute(stmt2)
        
        db.commit()
        return result.rowcount > 0
    
    @staticmethod
    def delete_path(db: Session, path_id: int) -> bool:
        """Delete a learning path (soft delete via is_active)."""
        path = db.query(LearningPath).filter(LearningPath.id == path_id).first()
        if not path:
            return False
        
        path.is_active = False
        db.commit()
        return True
