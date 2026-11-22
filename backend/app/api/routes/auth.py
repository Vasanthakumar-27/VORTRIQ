"""
Authentication Routes - Register, Login, and User Profile endpoints
"""

import os
import uuid
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.user import UserCreate, UserResponse, Token, ProfileUpdate, ChangePassword, ForgotPassword, ResetPassword
from app.services.user import UserService
from app.core.security import create_access_token
from app.api.deps import get_current_active_user
from app.models.user import User
from app.logging_config import auth_logger
from app.utils.email import send_reset_email
from app.config import settings

UPLOADS_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "..", "uploads", "avatars")

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register New User",
    description="Create a new user account with email, username, and password."
)
async def register(
    user_data: UserCreate,
    db: Annotated[Session, Depends(get_db)]
) -> UserResponse:
    """
    Register a new user account.
    
    - **email**: Valid email address (unique)
    - **username**: 3-50 characters, alphanumeric and underscores only (unique)
    - **password**: Minimum 8 characters with uppercase, lowercase, and digit
    """
    user_service = UserService(db)
    
    # Check if email already exists
    if user_service.get_by_email(user_data.email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Check if username already exists
    if user_service.get_by_username(user_data.username):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    # Create user
    user = user_service.create(user_data)
    auth_logger.info("New user registered: id=%s username=%s", user.id, user.username)
    return user


@router.post(
    "/login",
    response_model=Token,
    summary="User Login",
    description="Authenticate user and return JWT access token."
)
async def login(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: Annotated[Session, Depends(get_db)]
) -> Token:
    """
    Authenticate user with email and password.
    
    Returns JWT access token for subsequent authenticated requests.
    
    Note: Uses OAuth2PasswordRequestForm which expects 'username' field.
    Pass the email address in the 'username' field.
    """
    user_service = UserService(db)
    
    # Authenticate user (form_data.username contains email)
    user = user_service.authenticate(form_data.username, form_data.password)
    
    if not user:
        auth_logger.warning("Failed login attempt for email=%s", form_data.username)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user_service.is_active(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive"
        )

    # Create access token
    access_token = create_access_token(subject=user.id)
    auth_logger.info("User logged in: id=%s username=%s", user.id, user.username)

    return Token(access_token=access_token, token_type="bearer")


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get Current User",
    description="Get the currently authenticated user's profile."
)
async def get_me(
    current_user: Annotated[User, Depends(get_current_active_user)]
) -> UserResponse:
    """
    Get current user profile.
    
    Requires valid JWT token in Authorization header.
    """
    return current_user


@router.get(
    "/verify",
    summary="Verify Token",
    description="Verify if the current JWT token is valid."
)
async def verify_token(
    current_user: Annotated[User, Depends(get_current_active_user)]
) -> dict:
    """
    Verify JWT token validity.
    
    Returns user info if token is valid.
    """
    return {
        "valid": True,
        "user_id": current_user.id,
        "username": current_user.username
    }


@router.get(
    "/profile",
    response_model=UserResponse,
    summary="Get User Profile",
    description="Get the current user's profile details."
)
async def get_profile(
    current_user: Annotated[User, Depends(get_current_active_user)]
) -> UserResponse:
    """
    Get current user's profile.
    """
    return current_user


@router.put(
    "/profile",
    response_model=UserResponse,
    summary="Update Profile",
    description="Update the current user's profile information."
)
async def update_profile(
    profile_data: ProfileUpdate,
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)]
) -> UserResponse:
    """
    Update user profile.
    
    Note: Extended profile fields will be added in future updates.
    """
    user_service = UserService(db)
    updated_user = user_service.update_profile(current_user, profile_data.model_dump(exclude_unset=True))
    return updated_user


@router.post(
    "/change-password",
    summary="Change Password",
    description="Change the current user's password."
)
async def change_password(
    password_data: ChangePassword,
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)]
) -> dict:
    """
    Change user password.
    
    Requires current password for verification.
    """
    user_service = UserService(db)
    
    if not user_service.change_password(
        current_user, 
        password_data.current_password, 
        password_data.new_password
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )
    
    return {"message": "Password changed successfully"}


@router.post(
    "/avatar",
    summary="Upload Avatar",
    description="Upload a profile picture (JPEG/PNG, max 5 MB).",
)
async def upload_avatar(
    file: Annotated[UploadFile, File(description="Image file (JPEG or PNG)")],
    current_user: Annotated[User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)],
) -> dict:
    """Upload and save the user's avatar image."""
    ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
    MAX_SIZE = 5 * 1024 * 1024  # 5 MB

    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPEG, PNG, WebP, or GIF images are allowed",
        )

    contents = await file.read()
    if len(contents) > MAX_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image must be smaller than 5 MB",
        )

    os.makedirs(UPLOADS_DIR, exist_ok=True)
    ext = (file.filename or "avatar").rsplit(".", 1)[-1].lower()
    filename = f"{current_user.id}_{uuid.uuid4().hex[:8]}.{ext}"
    save_path = os.path.join(UPLOADS_DIR, filename)

    with open(save_path, "wb") as f:
        f.write(contents)

    avatar_url = f"/uploads/avatars/{filename}"
    user_service = UserService(db)
    user_service.update_profile(current_user, {"avatar_url": avatar_url})
    auth_logger.info("Avatar uploaded: user_id=%s filename=%s", current_user.id, filename)
    return {"avatar_url": avatar_url}


@router.post(
    "/forgot-password",
    summary="Request Password Reset",
    description="Generate a reset token for the given email address.",
)
async def forgot_password(
    body: ForgotPassword,
    db: Annotated[Session, Depends(get_db)],
) -> dict:
    """
    Request a password reset token.

    In production this would send an email; here we return the token directly
    so developers can test the flow without an email provider configured.
    The token expires in 2 hours.
    """
    user_service = UserService(db)
    token = user_service.create_reset_token(body.email)
    # Always return 200 to avoid leaking which emails are registered
    if token:
        email_sent = send_reset_email(body.email, token)
        auth_logger.info(
            "Password reset requested for email=%s email_sent=%s",
            body.email,
            email_sent,
        )
    # In dev (no SMTP configured) expose the token so the flow can be tested manually.
    # In production SMTP_HOST must be set; the token field is omitted from the response.
    response: dict = {
        "message": "If that email is registered you will receive reset instructions.",
    }
    if settings.APP_ENVIRONMENT == "development" and token:
        response["reset_token"] = token
    return response


@router.post(
    "/reset-password",
    summary="Reset Password",
    description="Set a new password using a valid reset token.",
)
async def reset_password(
    body: ResetPassword,
    db: Annotated[Session, Depends(get_db)],
) -> dict:
    """Reset password using a token received from /forgot-password."""
    user_service = UserService(db)
    success = user_service.reset_password_with_token(body.token, body.new_password)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )
    auth_logger.info("Password successfully reset via token")
    return {"message": "Password reset successfully. Please log in with your new password."}

