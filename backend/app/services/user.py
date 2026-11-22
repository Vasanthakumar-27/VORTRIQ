"""
User Service - Business logic for user operations
"""

from typing import Optional
from datetime import datetime, timedelta
import secrets
from sqlalchemy.orm import Session
from app.models.user import User
from app.schemas.user import UserCreate
from app.core.security import get_password_hash, verify_password


class UserService:
    """
    Service class for user-related operations.
    Encapsulates business logic and database operations.
    """
    
    def __init__(self, db: Session):
        """Initialize service with database session"""
        self.db = db
    
    def get_by_id(self, user_id: int) -> Optional[User]:
        """
        Get user by ID.
        
        Args:
            user_id: The user's ID
        
        Returns:
            User object or None if not found
        """
        return self.db.query(User).filter(User.id == user_id).first()
    
    def get_by_email(self, email: str) -> Optional[User]:
        """
        Get user by email address.
        
        Args:
            email: User's email address
        
        Returns:
            User object or None if not found
        """
        return self.db.query(User).filter(User.email == email.lower()).first()
    
    def get_by_username(self, username: str) -> Optional[User]:
        """
        Get user by username.
        
        Args:
            username: User's username
        
        Returns:
            User object or None if not found
        """
        return self.db.query(User).filter(User.username == username.lower()).first()
    
    def create(self, user_data: UserCreate) -> User:
        """
        Create a new user.
        
        Args:
            user_data: User registration data
        
        Returns:
            Created User object
        """
        user = User(
            email=user_data.email.lower(),
            username=user_data.username.lower(),
            hashed_password=get_password_hash(user_data.password),
            is_verified=True,  # No email verification flow — mark verified on registration
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user
    
    def authenticate(self, email: str, password: str) -> Optional[User]:
        """
        Authenticate user with email and password.
        
        Args:
            email: User's email address
            password: Plain text password
        
        Returns:
            User object if authentication successful, None otherwise
        """
        user = self.get_by_email(email)
        if not user:
            return None
        if not verify_password(password, user.hashed_password):
            return None
        return user
    
    def is_active(self, user: User) -> bool:
        """Check if user account is active"""
        return user.is_active

    def change_password(self, user: User, current_password: str, new_password: str) -> bool:
        """
        Change user's password.
        
        Args:
            user: User object
            current_password: Current password for verification
            new_password: New password to set
        
        Returns:
            True if password changed successfully, False if current password is wrong
        """
        if not verify_password(current_password, user.hashed_password):
            return False
        
        user.hashed_password = get_password_hash(new_password)
        self.db.commit()
        self.db.refresh(user)
        return True

    def update_profile(self, user: User, profile_data: dict) -> User:
        """
        Update user profile fields.
        
        Args:
            user: User object
            profile_data: Dictionary of profile fields to update
        
        Returns:
            Updated User object
        """
        allowed_fields = {
            'username', 'email', 'full_name', 'phone', 'location',
            'occupation', 'company', 'bio', 'website',
            'github', 'linkedin', 'gmail_contact', 'avatar_url',
        }
        for field, value in profile_data.items():
            if field in allowed_fields and hasattr(user, field):
                setattr(user, field, value)
        self.db.commit()
        self.db.refresh(user)
        return user

    # ── Streak & XP ─────────────────────────────────────────────────────────

    def update_streak_and_xp(self, user: User, xp_gain: int = 0) -> User:
        """Update daily streak and award XP. Call after a correct submission."""
        from datetime import date
        today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        last = user.last_active_date
        yesterday = today - timedelta(days=1)

        if last is None:
            user.current_streak = 1
        elif last >= today:
            # Already active today — no streak change
            pass
        elif last >= yesterday:
            # Was active yesterday — extend streak
            user.current_streak = (user.current_streak or 0) + 1
        else:
            # Gap longer than one day — reset
            user.current_streak = 1

        if user.current_streak > (user.longest_streak or 0):
            user.longest_streak = user.current_streak

        user.last_active_date = today
        user.total_xp = (user.total_xp or 0) + xp_gain
        self.db.commit()
        self.db.refresh(user)
        return user

    def award_xp(self, user: User, amount: int) -> User:
        """Award XP without touching streak."""
        user.total_xp = (user.total_xp or 0) + amount
        self.db.commit()
        self.db.refresh(user)
        return user

    # ── Password reset ───────────────────────────────────────────────────────

    def create_reset_token(self, email: str) -> Optional[str]:
        """
        Generate a reset token for the given email.
        Returns the token string (caller logs/emails it), or None if email not found.
        """
        user = self.get_by_email(email)
        if not user or not user.is_active:
            return None
        token = secrets.token_urlsafe(32)
        user.reset_token = token
        user.reset_token_expires = datetime.utcnow() + timedelta(hours=2)
        self.db.commit()
        return token

    def reset_password_with_token(self, token: str, new_password: str) -> bool:
        """
        Validate token and set new password.
        Returns True on success, False if token is invalid or expired.
        """
        user = self.db.query(User).filter(User.reset_token == token).first()
        if not user:
            return False
        if not user.reset_token_expires or user.reset_token_expires < datetime.utcnow():
            return False
        user.hashed_password = get_password_hash(new_password)
        user.reset_token = None
        user.reset_token_expires = None
        self.db.commit()
        return True
