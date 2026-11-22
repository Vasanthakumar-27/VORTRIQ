"""
Recommendations Engine - Personalized Learning Path Suggestions
Uses user progress data to recommend optimal learning paths
"""

from typing import List, Dict, Optional, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from app.models.user import User
from app.models.scenario import Scenario, ScenarioMode, DifficultyLevel, UserProgress
from app.models.learning_path import LearningPath, user_learning_paths, learning_path_scenarios


class RecommendationEngine:
    """Generate personalized learning path recommendations."""
    
    @staticmethod
    def calculate_user_skill_level(db: Session, user_id: int) -> Dict[str, float]:
        """
        Calculate user's skill levels across different dimensions (0-100).
        
        Dimensions:
        - debugging: pass rate on all scenarios
        - algorithms: pass rate on advanced scenarios
        - system_design: project challenge success
        - performance: challenge mode with high scores
        - pattern_recognition: learning mode mastery
        """
        # Overall pass rate
        total = db.query(func.count(UserProgress.id)).filter(
            UserProgress.user_id == user_id
        ).scalar() or 0
        
        if total == 0:
            return {
                "debugging": 0,
                "algorithms": 0,
                "system_design": 0,
                "performance": 0,
                "pattern_recognition": 0,
            }
        
        passed = db.query(func.count(UserProgress.id)).filter(
            UserProgress.user_id == user_id,
            UserProgress.is_correct == True,
        ).scalar() or 0
        
        # Debugging: overall success
        debugging_score = (passed / total * 100) if total > 0 else 0
        
        # Algorithms: advanced scenario success
        advanced_total = db.query(func.count(UserProgress.id)).join(
            Scenario, UserProgress.scenario_id == Scenario.id
        ).filter(
            UserProgress.user_id == user_id,
            Scenario.difficulty == DifficultyLevel.advanced,
        ).scalar() or 0
        
        advanced_passed = db.query(func.count(UserProgress.id)).join(
            Scenario, UserProgress.scenario_id == Scenario.id
        ).filter(
            UserProgress.user_id == user_id,
            UserProgress.is_correct == True,
            Scenario.difficulty == DifficultyLevel.advanced,
        ).scalar() or 0
        
        algorithms_score = (advanced_passed / advanced_total * 100) if advanced_total > 0 else 0
        
        # Performance: high-scoring challenge mode
        challenge_high = db.query(func.count(UserProgress.id)).join(
            Scenario, UserProgress.scenario_id == Scenario.id
        ).filter(
            UserProgress.user_id == user_id,
            Scenario.mode == ScenarioMode.challenge,
            UserProgress.score >= 80,
        ).scalar() or 0
        
        challenge_total = db.query(func.count(UserProgress.id)).join(
            Scenario, UserProgress.scenario_id == Scenario.id
        ).filter(
            UserProgress.user_id == user_id,
            Scenario.mode == ScenarioMode.challenge,
        ).scalar() or 0
        
        performance_score = (challenge_high / challenge_total * 100) if challenge_total > 0 else 0
        
        # Pattern recognition: learning mode mastery
        learning_passed = db.query(func.count(UserProgress.id)).join(
            Scenario, UserProgress.scenario_id == Scenario.id
        ).filter(
            UserProgress.user_id == user_id,
            UserProgress.is_correct == True,
            Scenario.mode == ScenarioMode.learning,
        ).scalar() or 0
        
        learning_total = db.query(func.count(UserProgress.id)).join(
            Scenario, UserProgress.scenario_id == Scenario.id
        ).filter(
            UserProgress.user_id == user_id,
            Scenario.mode == ScenarioMode.learning,
        ).scalar() or 0
        
        pattern_score = (learning_passed / learning_total * 100) if learning_total > 0 else 0
        
        return {
            "debugging": float(debugging_score),
            "algorithms": float(algorithms_score),
            "system_design": 0.0,  # From projects (can be enhanced)
            "performance": float(performance_score),
            "pattern_recognition": float(pattern_score),
        }
    
    @staticmethod
    def get_next_recommended_paths(
        db: Session, user_id: int, limit: int = 3
    ) -> List[Dict]:
        """
        Recommend learning paths the user should take next.
        
        Algorithm:
        1. Exclude already enrolled paths
        2. Score remaining paths by difficulty progression
        3. Return top 3 with scores
        """
        # Get enrolled paths
        enrolled_ids = db.query(user_learning_paths.c.learning_path_id).filter(
            user_learning_paths.c.user_id == user_id
        ).all()
        enrolled_ids = [r[0] for r in enrolled_ids]
        
        # Get all active paths not enrolled
        available = db.query(LearningPath).filter(
            LearningPath.is_active == True,
            ~LearningPath.id.in_(enrolled_ids) if enrolled_ids else True,
        ).all()
        
        if not available:
            return []
        
        # Get user's current max difficulty
        max_solved_difficulty = db.query(Scenario.difficulty).join(
            UserProgress, Scenario.id == UserProgress.scenario_id
        ).filter(
            UserProgress.user_id == user_id,
            UserProgress.is_correct == True,
        ).order_by(Scenario.difficulty.desc()).first()
        
        recommendations = []
        
        for path in available:
            # Score based on difficulty progression
            if max_solved_difficulty is None:
                # New user: recommend beginner
                difficulty_match_score = 100 if path.difficulty == DifficultyLevel.beginner else 50
            elif path.difficulty == DifficultyLevel.beginner:
                difficulty_match_score = 30  # Already past beginner
            elif path.difficulty == DifficultyLevel.intermediate:
                difficulty_match_score = 90  # Good progression
            else:  # advanced
                difficulty_match_score = 70  # Challenging but good
            
            # Bonus for paths that complement weak skills
            user_skills = RecommendationEngine.calculate_user_skill_level(db, user_id)
            skill_bonus = 0
            if user_skills["pattern_recognition"] < 50:
                skill_bonus += 20 if "Fundamentals" in path.title else 0
            if user_skills["debugging"] < 60:
                skill_bonus += 20 if "Debugging" in path.title else 0
            
            final_score = min(100, difficulty_match_score + skill_bonus)
            
            recommendations.append({
                "path_id": path.id,
                "title": path.title,
                "description": path.description,
                "difficulty": path.difficulty.value,
                "estimated_hours": path.estimated_hours,
                "scenario_count": len(path.scenarios),
                "recommendation_score": final_score,
                "reason": f"Recommended based on difficulty progression and skill gaps",
            })
        
        # Sort by score and return top N
        recommendations.sort(key=lambda x: x["recommendation_score"], reverse=True)
        return recommendations[:limit]
    
    @staticmethod
    def get_skill_gaps(db: Session, user_id: int) -> Dict[str, Dict]:
        """
        Identify user's skill gaps and recommend content to address them.
        
        Returns:
        {
            "skill_name": {
                "current_score": float,
                "target_score": float,
                "gap": float,
                "recommended_paths": [...]
            }
        }
        """
        skills = RecommendationEngine.calculate_user_skill_level(db, user_id)
        target = 80.0
        
        gaps = {}
        for skill, score in skills.items():
            gap = max(0, target - score)
            
            # Map skills to paths
            path_keywords = {
                "debugging": ["Debugging", "Bug"],
                "algorithms": ["Algorithm", "Advanced"],
                "pattern_recognition": ["Fundamentals", "Learning"],
                "performance": ["Optimization", "Advanced"],
            }
            
            if gap > 0:
                relevant_paths = db.query(LearningPath).filter(
                    LearningPath.is_active == True,
                ).all()
                
                matching_paths = [
                    p for p in relevant_paths
                    if any(keyword in p.title for keyword in path_keywords.get(skill, []))
                ]
                
                gaps[skill] = {
                    "current_score": float(score),
                    "target_score": float(target),
                    "gap": float(gap),
                    "recommended_paths": [
                        {
                            "id": p.id,
                            "title": p.title,
                            "difficulty": p.difficulty.value,
                        }
                        for p in matching_paths[:2]
                    ],
                }
        
        return gaps
    
    @staticmethod
    def get_challenge_recommendations(db: Session, user_id: int) -> List[Dict]:
        """
        Recommend specific challenge scenarios based on user's performance.
        
        Algorithm:
        1. Find scenarios user hasn't solved yet
        2. Filter by just-above current difficulty
        3. Score by relevance to weak areas
        4. Return top 5 challenging scenarios
        """
        # Get attempted and solved scenario IDs
        attempted = db.query(UserProgress.scenario_id).filter(
            UserProgress.user_id == user_id
        ).all()
        attempted = [r[0] for r in attempted]
        
        solved = db.query(UserProgress.scenario_id).filter(
            UserProgress.user_id == user_id,
            UserProgress.is_correct == True,
        ).all()
        solved = [r[0] for r in solved]
        
        # Get unsolved scenarios
        unsolved = db.query(Scenario).filter(
            Scenario.mode == ScenarioMode.challenge,
            Scenario.is_active == True,
            ~Scenario.id.in_(solved) if solved else True,
        ).order_by(Scenario.difficulty, Scenario.order_index).all()
        
        # Score by difficulty gap (should be slightly above current achieved)
        max_solved_difficulty = db.query(Scenario.difficulty).filter(
            Scenario.id.in_(solved) if solved else False
        ).order_by(Scenario.difficulty).all()
        
        recommendations = []
        for scenario in unsolved[:10]:  # Limit to top 10
            difficulty_score = 100  # Base score
            
            # Prefer scenarios just above current level
            if scenario.difficulty == DifficultyLevel.intermediate:
                difficulty_score = 95
            elif scenario.difficulty == DifficultyLevel.advanced:
                difficulty_score = 85
            else:
                difficulty_score = 70
            
            recommendations.append({
                "scenario_id": scenario.id,
                "title": scenario.title,
                "difficulty": scenario.difficulty.value,
                "bug_type": scenario.bug_type,
                "recommendation_score": difficulty_score,
            })
        
        recommendations.sort(key=lambda x: x["recommendation_score"], reverse=True)
        return recommendations[:5]
    
    @staticmethod
    def get_personalized_dashboard(db: Session, user_id: int) -> Dict:
        """
        Get complete personalized dashboard data.
        
        Includes skills, gaps, recommendations, and challenges.
        """
        return {
            "skill_levels": RecommendationEngine.calculate_user_skill_level(db, user_id),
            "skill_gaps": RecommendationEngine.get_skill_gaps(db, user_id),
            "recommended_paths": RecommendationEngine.get_next_recommended_paths(db, user_id),
            "recommended_challenges": RecommendationEngine.get_challenge_recommendations(db, user_id),
        }
