from app.core.config import settings
from app.services.email.sender import EmailSender
from app.services.email.dev import DevEmailSender, get_dev_outbox, clear_dev_outbox
from app.services.email.smtp import SMTPEmailSender


def get_email_sender() -> EmailSender:
    """Factory to get configured email sender based on environment."""
    if settings.EMAIL_BACKEND.lower() == "smtp":
        return SMTPEmailSender()
    return DevEmailSender()


__all__ = ["EmailSender", "DevEmailSender", "SMTPEmailSender", "get_email_sender", "get_dev_outbox", "clear_dev_outbox"]
