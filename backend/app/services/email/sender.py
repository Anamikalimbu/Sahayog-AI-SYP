from abc import ABC, abstractmethod
from typing import Optional


class EmailSender(ABC):
    @abstractmethod
    async def send_email(
        self,
        to_email: str,
        subject: str,
        text_content: str,
        html_content: Optional[str] = None,
    ) -> bool:
        """Send an email."""
        pass
