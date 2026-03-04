"""
User Service - Business logic for user operations
"""

from typing import Optional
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
            hashed_password=get_password_hash(user_data.password)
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
        # For now, we don't have extended profile fields in the User model
        # This is a placeholder for future profile extension
        self.db.commit()
        self.db.refresh(user)
        return user
