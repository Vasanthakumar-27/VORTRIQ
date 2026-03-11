"""
User Schemas - Pydantic models for request/response validation
"""

from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, field_validator
import re



class UserBase(BaseModel):
    """Base schema with shared user fields"""
    email: EmailStr
    username: str = Field(..., min_length=3, max_length=50)
    
    @field_validator('username')
    @classmethod
    def validate_username(cls, v: str) -> str:
        """Ensure username contains only valid characters"""
        if not re.match(r'^[a-zA-Z0-9_]+$', v):
            raise ValueError('Username can only contain letters, numbers, and underscores')
        return v.lower()


class UserCreate(UserBase):
    """Schema for user registration"""
    password: str = Field(..., min_length=8, max_length=100)
    
    @field_validator('password')
    @classmethod
    def validate_password(cls, v: str) -> str:
        """Ensure password meets security requirements"""
        if not re.search(r'[A-Z]', v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not re.search(r'[a-z]', v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not re.search(r'\d', v):
            raise ValueError('Password must contain at least one digit')
        return v


class UserLogin(BaseModel):
    """Schema for user login"""
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    """Schema for user response (excludes sensitive data)"""
    id: int
    email: EmailStr
    username: str
    is_active: bool
    is_verified: bool
    is_admin: bool = False
    created_at: datetime
    # Extended profile fields
    full_name: str | None = None
    phone: str | None = None
    location: str | None = None
    occupation: str | None = None
    company: str | None = None
    bio: str | None = None
    website: str | None = None
    avatar_url: str | None = None
    github: str | None = None
    linkedin: str | None = None
    gmail_contact: str | None = None
    # Gamification
    current_streak: int = 0
    longest_streak: int = 0
    total_xp: int = 0

    class Config:
        from_attributes = True


class UserInDB(UserResponse):
    """Schema for internal user representation"""
    hashed_password: str


class Token(BaseModel):
    """JWT token response schema"""
    access_token: str
    token_type: str = "bearer"


class TokenPayload(BaseModel):
    """JWT token payload schema"""
    sub: int  # User ID
    exp: datetime


class ProfileUpdate(BaseModel):
    """Schema for updating user profile"""
    full_name: str | None = Field(None, max_length=100)
    phone: str | None = Field(None, max_length=20)
    location: str | None = Field(None, max_length=100)
    occupation: str | None = Field(None, max_length=100)
    company: str | None = Field(None, max_length=100)
    bio: str | None = Field(None, max_length=500)
    website: str | None = Field(None, max_length=200)
    github: str | None = Field(None, max_length=100)
    linkedin: str | None = Field(None, max_length=200)
    gmail_contact: str | None = Field(None, max_length=255)


class ForgotPassword(BaseModel):
    """Request a password-reset token via email."""
    email: EmailStr


class ResetPassword(BaseModel):
    """Set a new password using a reset token."""
    token: str = Field(..., min_length=32)
    new_password: str = Field(..., min_length=8, max_length=100)

    @field_validator('new_password')
    @classmethod
    def validate_new_password(cls, v: str) -> str:
        if not re.search(r'[A-Z]', v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not re.search(r'[a-z]', v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not re.search(r'\d', v):
            raise ValueError('Password must contain at least one digit')
        return v


class ChangePassword(BaseModel):
    """Schema for changing password"""
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=100)
    
    @field_validator('new_password')
    @classmethod
    def validate_new_password(cls, v: str) -> str:
        """Ensure new password meets security requirements"""
        if not re.search(r'[A-Z]', v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not re.search(r'[a-z]', v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not re.search(r'\d', v):
            raise ValueError('Password must contain at least one digit')
        return v
