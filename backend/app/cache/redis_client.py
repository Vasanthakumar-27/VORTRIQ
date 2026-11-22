"""
Redis Cache Client — Connects to Redis with fallback to in-process cache.

This module provides:
- Redis connection management with automatic reconnection
- Thread-safe operations
- Fallback to in-process cache if Redis is unavailable
- Comprehensive error handling and logging
"""

import json
import logging
import time
from typing import Any, Optional, Callable
from functools import wraps
import redis
from redis.exceptions import RedisError, ConnectionError, TimeoutError as RedisTimeoutError
import threading

logger = logging.getLogger(__name__)


class RedisClient:
    """
    Redis connection wrapper with automatic fallback to in-process cache.
    
    Strategy:
    - Attempts to connect to Redis at initialization
    - If connection fails, falls back to in-process cache (dict-based)
    - Provides same interface for both modes
    - Thread-safe operations with locks
    """
    
    def __init__(self, host: str = "localhost", port: int = 6379, db: int = 0, 
                 password: Optional[str] = None, socket_timeout: float = 2.0):
        """
        Initialize Redis client with fallback.
        
        Args:
            host: Redis server host
            port: Redis server port
            db: Redis database number (0-15)
            password: Redis password if authentication required
            socket_timeout: Connection timeout in seconds
        """
        self.host = host
        self.port = port
        self.db = db
        self.password = password
        self.socket_timeout = socket_timeout
        
        self._redis_client: Optional[redis.Redis] = None
        self._in_process_cache: dict = {}
        self._is_redis_available = False
        self._lock = threading.Lock()
        self._last_connection_attempt = 0
        self._reconnect_delay = 5  # Wait 5 seconds before retry
        
        # Try to connect
        self._attempt_redis_connection()
    
    def _attempt_redis_connection(self) -> bool:
        """
        Attempt to connect to Redis server.
        
        Returns:
            True if connection successful, False if fallback to in-process cache
        """
        now = time.time()
        
        # Don't attempt too frequently (avoid spam)
        if now - self._last_connection_attempt < self._reconnect_delay:
            return self._is_redis_available
        
        self._last_connection_attempt = now
        
        try:
            client = redis.Redis(
                host=self.host,
                port=self.port,
                db=self.db,
                password=self.password,
                socket_timeout=self.socket_timeout,
                decode_responses=True,  # Decode to strings automatically
                socket_connect_timeout=self.socket_timeout,
            )
            
            # Test the connection with a ping
            client.ping()
            
            self._redis_client = client
            self._is_redis_available = True
            logger.info(f"✓ Connected to Redis at {self.host}:{self.port}")
            return True
            
        except (ConnectionError, RedisTimeoutError) as e:
            logger.warning(
                f"⚠ Redis unavailable at {self.host}:{self.port}: {e}. "
                f"Using in-process cache as fallback."
            )
            self._is_redis_available = False
            return False
        except Exception as e:
            logger.error(f"✗ Unexpected error connecting to Redis: {type(e).__name__}: {e}")
            self._is_redis_available = False
            return False
    
    @property
    def is_available(self) -> bool:
        """Check if Redis is currently available."""
        if not self._is_redis_available and self._redis_client:
            # Periodically try to reconnect
            self._attempt_redis_connection()
        return self._is_redis_available
    
    def get(self, key: str) -> Optional[str]:
        """
        Get value from cache.
        
        Args:
            key: Cache key
            
        Returns:
            Cached value as string, or None if not found
        """
        try:
            if self.is_available:
                value = self._redis_client.get(key)
                if value:
                    logger.debug(f"Cache HIT (Redis): {key}")
                return value
        except RedisError as e:
            logger.warning(f"⚠ Redis GET error for {key}: {e}. Falling back to in-process.")
            self._is_redis_available = False
        
        # Fallback to in-process cache
        with self._lock:
            value = self._in_process_cache.get(key)
            if value:
                logger.debug(f"Cache HIT (In-process): {key}")
            return value
    
    def set(self, key: str, value: str, ex: Optional[int] = None) -> bool:
        """
        Set value in cache with optional expiration.
        
        Args:
            key: Cache key
            value: Value to cache (will be stored as string)
            ex: Expiration time in seconds (None = no expiration)
            
        Returns:
            True if set successfully
        """
        try:
            if self.is_available:
                self._redis_client.setex(key, ex or 86400, value) if ex else self._redis_client.set(key, value)
                logger.debug(f"Cache SET (Redis): {key} (ttl={ex}s)")
                return True
        except RedisError as e:
            logger.warning(f"⚠ Redis SET error for {key}: {e}. Falling back to in-process.")
            self._is_redis_available = False
        
        # Fallback to in-process cache
        with self._lock:
            self._in_process_cache[key] = value
            logger.debug(f"Cache SET (In-process): {key}")
        
        return True
    
    def delete(self, key: str) -> bool:
        """
        Delete value from cache.
        
        Args:
            key: Cache key
            
        Returns:
            True if deleted, False if key not found
        """
        try:
            if self.is_available:
                result = self._redis_client.delete(key)
                logger.debug(f"Cache DELETE (Redis): {key}")
                return bool(result)
        except RedisError as e:
            logger.warning(f"⚠ Redis DELETE error for {key}: {e}. Falling back to in-process.")
            self._is_redis_available = False
        
        # Fallback to in-process cache
        with self._lock:
            if key in self._in_process_cache:
                del self._in_process_cache[key]
                logger.debug(f"Cache DELETE (In-process): {key}")
                return True
        
        return False
    
    def exists(self, key: str) -> bool:
        """Check if key exists in cache."""
        try:
            if self.is_available:
                return bool(self._redis_client.exists(key))
        except RedisError:
            self._is_redis_available = False
        
        with self._lock:
            return key in self._in_process_cache
    
    def clear(self) -> None:
        """Clear all cache entries."""
        try:
            if self.is_available:
                self._redis_client.flushdb()
                logger.info("Cache FLUSHED (Redis)")
                return
        except RedisError as e:
            logger.warning(f"⚠ Redis FLUSH error: {e}")
            self._is_redis_available = False
        
        with self._lock:
            self._in_process_cache.clear()
            logger.info("Cache FLUSHED (In-process)")
    
    def get_json(self, key: str) -> Optional[Any]:
        """
        Get and deserialize JSON from cache.
        
        Args:
            key: Cache key
            
        Returns:
            Python object, or None if not found
        """
        value = self.get(key)
        if value:
            try:
                return json.loads(value)
            except json.JSONDecodeError:
                logger.error(f"Failed to deserialize JSON for key {key}")
                return None
        return None
    
    def set_json(self, key: str, value: Any, ex: Optional[int] = None) -> bool:
        """
        Serialize and cache JSON.
        
        Args:
            key: Cache key
            value: Python object to cache
            ex: Expiration time in seconds
            
        Returns:
            True if set successfully
        """
        try:
            json_str = json.dumps(value)
            return self.set(key, json_str, ex=ex)
        except (TypeError, json.JSONEncodeError) as e:
            logger.error(f"Failed to serialize JSON for key {key}: {e}")
            return False
    
    def close(self) -> None:
        """Close Redis connection."""
        if self._redis_client:
            try:
                self._redis_client.close()
                logger.info("Redis connection closed")
            except Exception as e:
                logger.warning(f"Error closing Redis connection: {e}")
            finally:
                self._redis_client = None
                self._is_redis_available = False


def cache_decorator(ttl: int = 3600, key_prefix: str = "cache"):
    """
    Decorator to cache function results.
    
    Usage:
        @cache_decorator(ttl=300, key_prefix="scenario_list")
        def get_scenarios(mode: str) -> List[Scenario]:
            # Function body
            return scenarios
    
    Args:
        ttl: Time-to-live in seconds (default: 1 hour)
        key_prefix: Prefix for cache keys
    """
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        def wrapper(redis_client: RedisClient, *args, **kwargs):
            # Build cache key from function name and arguments
            cache_key = f"{key_prefix}:{func.__name__}:{args}:{kwargs}"
            
            # Try to get from cache
            cached = redis_client.get_json(cache_key)
            if cached is not None:
                logger.debug(f"Cache HIT: {func.__name__}")
                return cached
            
            # Cache miss - call function
            logger.debug(f"Cache MISS: {func.__name__}")
            result = func(redis_client, *args, **kwargs)
            
            # Cache the result
            redis_client.set_json(cache_key, result, ex=ttl)
            
            return result
        
        return wrapper
    return decorator


# Global Redis client instance (initialized in app startup)
redis_client: Optional[RedisClient] = None


def get_redis_client() -> RedisClient:
    """Get the global Redis client instance."""
    global redis_client
    if redis_client is None:
        raise RuntimeError("Redis client not initialized. Call initialize_redis_client() first.")
    return redis_client


def initialize_redis_client(host: str = "localhost", port: int = 6379, 
                           db: int = 0, password: Optional[str] = None) -> RedisClient:
    """
    Initialize the global Redis client.
    
    Should be called during application startup.
    
    Args:
        host: Redis server host
        port: Redis server port
        db: Redis database number
        password: Redis password if needed
        
    Returns:
        The initialized Redis client
    """
    global redis_client
    redis_client = RedisClient(host=host, port=port, db=db, password=password)
    return redis_client
