import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

from app.config import settings

logger = logging.getLogger(__name__)


def send_reset_email(to_email: str, reset_token: str) -> bool:
    """Send a password-reset email.

    Returns True if the email was dispatched successfully, False otherwise.
    If SMTP_HOST is not configured the function is a no-op and returns False so
    callers can fall back to the developer-friendly JSON token response.
    """
    if not settings.SMTP_HOST:
        return False

    reset_url = (
        f"{settings.FRONTEND_URL}/reset-password?token={reset_token}"
    )

    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Reset your VORTRIQ password"
    msg["From"] = settings.SMTP_FROM_EMAIL or settings.SMTP_USER
    msg["To"] = to_email

    plain = (
        f"You requested a password reset for your VORTRIQ account.\n\n"
        f"Reset your password here:\n{reset_url}\n\n"
        f"This link expires in 2 hours. If you did not request this, you can ignore this email."
    )
    html = f"""<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;background:#0A0F1C;color:#E5E7EB;padding:32px;">
  <div style="max-width:480px;margin:auto;background:#111827;border-radius:12px;padding:32px;border:1px solid #1d3a6e;">
    <h2 style="color:#60a5fa;margin-top:0;">Password Reset</h2>
    <p>You requested a password reset for your <strong>VORTRIQ</strong> account.</p>
    <p>
      <a href="{reset_url}"
         style="display:inline-block;padding:12px 24px;background:#0D4475;color:#fff;
                border-radius:8px;text-decoration:none;font-weight:bold;">
        Reset Password
      </a>
    </p>
    <p style="color:#9CA3AF;font-size:13px;">
      This link expires in 2 hours.<br>
      If you did not request this, you can safely ignore this email.
    </p>
  </div>
</body>
</html>"""

    msg.attach(MIMEText(plain, "plain"))
    msg.attach(MIMEText(html, "html"))

    try:
        if settings.SMTP_USE_TLS:
            server = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT)
            server.starttls()
        else:
            server = smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT)

        if settings.SMTP_USER:
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)

        sender = settings.SMTP_FROM_EMAIL or settings.SMTP_USER
        server.sendmail(sender, to_email, msg.as_string())
        server.quit()
        logger.info("Password reset email sent to %s", to_email)
        return True
    except Exception as exc:
        logger.warning("Failed to send password reset email to %s: %s", to_email, exc)
        return False
