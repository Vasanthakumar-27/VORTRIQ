"""
Owner / Admin Account Seeder
Creates the default admin account on first startup if it doesn't exist.
Credentials are controlled entirely via environment variables.
"""

from sqlalchemy.orm import Session
from app.models.user import User
from app.core.security import get_password_hash
from app.config import settings
import logging

logger = logging.getLogger("vortriq.seed_admin")


def seed_admin(db: Session) -> None:
    """
    Ensure the owner admin account exists.

    Safe to call on every startup — does nothing if the account already
    exists.  If it doesn't exist it is created with the credentials from
    settings (ADMIN_EMAIL / ADMIN_USERNAME / ADMIN_PASSWORD).
    """
    existing = db.query(User).filter(User.email == settings.ADMIN_EMAIL.lower()).first()

    if existing:
        # Make absolutely sure the account is still admin + active
        if not existing.is_admin or not existing.is_active:
            existing.is_admin = True
            existing.is_active = True
            db.commit()
            logger.info("Owner account restored to admin+active: %s", settings.ADMIN_EMAIL)
        return

    admin = User(
        email=settings.ADMIN_EMAIL.lower(),
        username=settings.ADMIN_USERNAME.lower(),
        hashed_password=get_password_hash(settings.ADMIN_PASSWORD),
        is_active=True,
        is_admin=True,
        is_verified=True,
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)

    logger.warning(
        "\n"
        "╔══════════════════════════════════════════════════════╗\n"
        "║           VORTRIQ OWNER ACCOUNT CREATED              ║\n"
        "╠══════════════════════════════════════════════════════╣\n"
        "║  Email    : %-40s║\n"
        "║  Username : %-40s║\n"
        "║  Password : %-40s║\n"
        "╠══════════════════════════════════════════════════════╣\n"
        "║  Change ADMIN_PASSWORD in .env before going to       ║\n"
        "║  production!                                         ║\n"
        "╚══════════════════════════════════════════════════════╝",
        settings.ADMIN_EMAIL + " ",
        settings.ADMIN_USERNAME + " ",
        settings.ADMIN_PASSWORD + " ",
    )
