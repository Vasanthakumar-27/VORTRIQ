"""
Rate Limiter — shared slowapi Limiter instance used across the app.
"""

from slowapi import Limiter
from slowapi.util import get_remote_address

# Key function: use authenticated user's remote IP as the rate-limit key.
# For more granular per-user limiting you can swap this for a user-id extractor.
limiter = Limiter(key_func=get_remote_address)
