import logging
from datetime import datetime, timezone
from typing import Dict, List, Optional
import uuid

from app.services.email.sender import EmailSender

logger = logging.getLogger(__name__)

# In-memory store for development outbox
_DEV_OUTBOX: List[Dict] = []


class DevEmailSender(EmailSender):
    """
    Development email sender.
    Prints formatted email notifications to console and preserves them
    in an in-memory outbox inspectable via GET /dev/outbox.
    """

    async def send_email(
        self,
        to_email: str,
        subject: str,
        text_content: str,
        html_content: Optional[str] = None,
    ) -> bool:
        message_id = str(uuid.uuid4())
        timestamp = datetime.now(timezone.utc).isoformat()
        
        email_record = {
            "id": message_id,
            "to": to_email,
            "subject": subject,
            "text": text_content,
            "html": html_content,
            "sent_at": timestamp,
        }
        _DEV_OUTBOX.append(email_record)

        print("\n" + "=" * 70)
        print(f"📧 [DEV EMAIL OUTBOX] To: {to_email}")
        print(f"📌 Subject: {subject}")
        print(f"🕒 Timestamp: {timestamp}")
        print("-" * 70)
        print(text_content.strip())
        print("=" * 70 + "\n")
        
        return True


def get_dev_outbox() -> List[Dict]:
    """Retrieve all simulated emails sent in this process."""
    return list(reversed(_DEV_OUTBOX))


def clear_dev_outbox() -> None:
    """Clear simulated emails."""
    _DEV_OUTBOX.clear()
