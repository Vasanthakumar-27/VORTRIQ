"""Cache module — Redis caching with fallback to in-process cache."""

from .redis_client import (
    RedisClient,
    get_redis_client,
    initialize_redis_client,
    cache_decorator,
)
from .cache_service import (
    CacheService,
    get_cache_service,
    initialize_cache_service,
)

__all__ = [
    "RedisClient",
    "get_redis_client",
    "initialize_redis_client",
    "cache_decorator",
    "CacheService",
    "get_cache_service",
    "initialize_cache_service",
]
