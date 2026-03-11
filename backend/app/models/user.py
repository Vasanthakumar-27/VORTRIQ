"""
User Model - Core user entity for authentication and tracking
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime
from app.database import Base



class User(Base):
    """
    User model for authentication and profile management.
    
    Attributes:
        id: Primary key
        email: Unique email address
        username: Unique username for display
        hashed_password: Bcrypt hashed password
        is_active: Account status
        is_verified: Email verification status
        created_at: Account creation timestamp
        updated_at: Last update timestamp
    """
    
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(50), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    
    # Account status
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Extended profile fields
    full_name = Column(String(100), nullable=True)
    phone = Column(String(20), nullable=True)
    location = Column(String(100), nullable=True)
    occupation = Column(String(100), nullable=True)
    company = Column(String(100), nullable=True)
    bio = Column(String(500), nullable=True)
    website = Column(String(200), nullable=True)
    avatar_url = Column(String(500), nullable=True)

    # Social / profile links
    github = Column(String(100), nullable=True)
    linkedin = Column(String(200), nullable=True)
    gmail_contact = Column(String(255), nullable=True)

    # Gamification / engagement
    current_streak = Column(Integer, default=0, nullable=False)
    longest_streak = Column(Integer, default=0, nullable=False)
    last_active_date = Column(DateTime, nullable=True)
    total_xp = Column(Integer, default=0, nullable=False)

    # Admin flag
    is_admin = Column(Boolean, default=False, nullable=False)

    # Password reset
    reset_token = Column(String(64), nullable=True)
    reset_token_expires = Column(DateTime, nullable=True)

    def __repr__(self):
        return f"<User(id={self.id}, username={self.username}, email={self.email})>"
