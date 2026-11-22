"""
Cache Service — High-level caching interface for application data.

This module provides domain-specific caching methods for:
- Scenario data (frequently accessed, rarely changed)
- User achievements (cached per user)
- Execution results (cached per submission)
- Leaderboard data (computed, expensive to generate)
"""

import logging
from typing import Any, List, Optional
from app.cache.redis_client import RedisClient, get_redis_client

logger = logging.getLogger(__name__)


class CacheService:
    """
    High-level cache service for VORTRIQ domain data.
    
    Provides caching for:
    - Scenarios (learning, practice, challenge modes)
    - User achievements and progress
    - Execution results and outputs
    - Leaderboard rankings
    """
    
    # Cache key prefixes
    SCENARIO_KEY = "scenario:{id}"
    SCENARIOS_LIST_KEY = "scenarios:{mode}:{difficulty}"
    SCENARIO_ALL_KEY = "scenarios:all"
    USER_ACHIEVEMENTS_KEY = "achievements:user:{user_id}"
    USER_PROGRESS_KEY = "progress:user:{user_id}"
    EXECUTION_RESULT_KEY = "execution:{submission_id}"
    LEADERBOARD_KEY = "leaderboard:{period}"
    
    # Cache TTLs (seconds)
    SCENARIO_TTL = 3600  # 1 hour - scenarios rarely change
    ACHIEVEMENTS_TTL = 300  # 5 minutes - achievements can be earned
    PROGRESS_TTL = 600  # 10 minutes - progress updates frequently
    EXECUTION_TTL = 7200  # 2 hours - execution results are immutable
    LEADERBOARD_TTL = 600  # 10 minutes - recalculate periodically
    
    def __init__(self, redis_client: RedisClient):
        """
        Initialize cache service.
        
        Args:
            redis_client: Redis client with fallback support
        """
        self.redis = redis_client
    
    # ===== SCENARIO CACHING =====
    
    def get_scenario(self, scenario_id: int) -> Optional[Any]:
        """Get cached scenario by ID."""
        key = self.SCENARIO_KEY.format(id=scenario_id)
        return self.redis.get_json(key)
    
    def set_scenario(self, scenario_id: int, scenario_data: Any) -> bool:
        """Cache a scenario."""
        key = self.SCENARIO_KEY.format(id=scenario_id)
        return self.redis.set_json(key, scenario_data, ex=self.SCENARIO_TTL)
    
    def invalidate_scenario(self, scenario_id: int) -> None:
        """Remove scenario from cache (called after updates)."""
        key = self.SCENARIO_KEY.format(id=scenario_id)
        self.redis.delete(key)
        # Also invalidate the "all scenarios" list since it changed
        self._invalidate_scenario_lists()
        logger.info(f"Invalidated cache for scenario {scenario_id}")
    
    def get_scenarios_by_mode(self, mode: str, difficulty: Optional[str] = None) -> Optional[List[Any]]:
        """Get cached scenarios filtered by mode and difficulty."""
        diff_suffix = f":{difficulty}" if difficulty else ":all"
        key = self.SCENARIOS_LIST_KEY.format(mode=mode, difficulty=diff_suffix)
        return self.redis.get_json(key)
    
    def set_scenarios_by_mode(self, mode: str, difficulty: Optional[str], scenarios: List[Any]) -> bool:
        """Cache scenarios list."""
        diff_suffix = f":{difficulty}" if difficulty else ":all"
        key = self.SCENARIOS_LIST_KEY.format(mode=mode, difficulty=diff_suffix)
        return self.redis.set_json(key, scenarios, ex=self.SCENARIO_TTL)
    
    def get_all_scenarios(self) -> Optional[List[Any]]:
        """Get cached list of all scenarios."""
        return self.redis.get_json(self.SCENARIO_ALL_KEY)
    
    def set_all_scenarios(self, scenarios: List[Any]) -> bool:
        """Cache all scenarios list."""
        return self.redis.set_json(self.SCENARIO_ALL_KEY, scenarios, ex=self.SCENARIO_TTL)
    
    def _invalidate_scenario_lists(self) -> None:
        """Invalidate all scenario list caches."""
        patterns = [
            self.SCENARIOS_LIST_KEY.format(mode="*", difficulty="*"),
            self.SCENARIO_ALL_KEY,
        ]
        # Note: Simple implementation - in production might use pattern matching
        self.redis.delete(self.SCENARIO_ALL_KEY)
    
    # ===== USER ACHIEVEMENTS CACHING =====
    
    def get_user_achievements(self, user_id: int) -> Optional[List[Any]]:
        """Get cached user achievements."""
        key = self.USER_ACHIEVEMENTS_KEY.format(user_id=user_id)
        return self.redis.get_json(key)
    
    def set_user_achievements(self, user_id: int, achievements: List[Any]) -> bool:
        """Cache user achievements."""
        key = self.USER_ACHIEVEMENTS_KEY.format(user_id=user_id)
        return self.redis.set_json(key, achievements, ex=self.ACHIEVEMENTS_TTL)
    
    def invalidate_user_achievements(self, user_id: int) -> None:
        """Remove user achievements from cache (called after earning new achievement)."""
        key = self.USER_ACHIEVEMENTS_KEY.format(user_id=user_id)
        self.redis.delete(key)
        # Also invalidate leaderboard since rankings changed
        self.redis.delete(self.LEADERBOARD_KEY.format(period="week"))
        self.redis.delete(self.LEADERBOARD_KEY.format(period="all-time"))
        logger.info(f"Invalidated achievement cache for user {user_id}")
    
    # ===== USER PROGRESS CACHING =====
    
    def get_user_progress(self, user_id: int) -> Optional[List[Any]]:
        """Get cached user progress."""
        key = self.USER_PROGRESS_KEY.format(user_id=user_id)
        return self.redis.get_json(key)
    
    def set_user_progress(self, user_id: int, progress: List[Any]) -> bool:
        """Cache user progress."""
        key = self.USER_PROGRESS_KEY.format(user_id=user_id)
        return self.redis.set_json(key, progress, ex=self.PROGRESS_TTL)
    
    def invalidate_user_progress(self, user_id: int) -> None:
        """Remove user progress from cache (called after submission)."""
        key = self.USER_PROGRESS_KEY.format(user_id=user_id)
        self.redis.delete(key)
        # Also invalidate leaderboard
        self.redis.delete(self.LEADERBOARD_KEY.format(period="week"))
        self.redis.delete(self.LEADERBOARD_KEY.format(period="all-time"))
        logger.info(f"Invalidated progress cache for user {user_id}")
    
    # ===== EXECUTION RESULT CACHING =====
    
    def get_execution_result(self, submission_id: int) -> Optional[Any]:
        """Get cached execution result."""
        key = self.EXECUTION_RESULT_KEY.format(submission_id=submission_id)
        return self.redis.get_json(key)
    
    def set_execution_result(self, submission_id: int, result: Any) -> bool:
        """Cache execution result (immutable)."""
        key = self.EXECUTION_RESULT_KEY.format(submission_id=submission_id)
        return self.redis.set_json(key, result, ex=self.EXECUTION_TTL)
    
    # ===== LEADERBOARD CACHING =====
    
    def get_leaderboard(self, period: str = "week") -> Optional[List[Any]]:
        """
        Get cached leaderboard.
        
        Args:
            period: "week", "month", or "all-time"
        """
        key = self.LEADERBOARD_KEY.format(period=period)
        return self.redis.get_json(key)
    
    def set_leaderboard(self, leaderboard: List[Any], period: str = "week") -> bool:
        """Cache leaderboard rankings."""
        key = self.LEADERBOARD_KEY.format(period=period)
        return self.redis.set_json(key, leaderboard, ex=self.LEADERBOARD_TTL)
    
    # ===== CACHE MANAGEMENT =====
    
    def clear_all(self) -> None:
        """Clear all cache (use carefully - only in tests or admin)."""
        self.redis.clear()
        logger.warning("All cache cleared")
    
    def get_stats(self) -> dict:
        """Get cache statistics (if Redis is available)."""
        stats = {
            "redis_available": self.redis.is_available,
            "backend": "redis" if self.redis.is_available else "in-process",
        }
        
        if self.redis.is_available:
            try:
                info = self.redis._redis_client.info()
                stats["memory_usage_mb"] = info.get("used_memory_mb", 0)
                stats["connected_clients"] = info.get("connected_clients", 0)
            except Exception:
                pass
        
        return stats


# Global cache service instance
_cache_service: Optional[CacheService] = None


def get_cache_service() -> CacheService:
    """Get the global cache service instance."""
    global _cache_service
    if _cache_service is None:
        raise RuntimeError("Cache service not initialized. Call initialize_cache_service() first.")
    return _cache_service


def initialize_cache_service(redis_client: RedisClient) -> CacheService:
    """
    Initialize the global cache service.
    
    Called during application startup.
    
    Args:
        redis_client: Redis client instance
        
    Returns:
        The initialized cache service
    """
    global _cache_service
    _cache_service = CacheService(redis_client)
    logger.info(f"Cache service initialized (backend: {'redis' if redis_client.is_available else 'in-process'})")
    return _cache_service
