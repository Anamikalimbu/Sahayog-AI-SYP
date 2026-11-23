import json
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from app.models.user import User
from app.core.config import settings


class NotificationChannel(ABC):
    @abstractmethod
    async def send(self, user: User, title: str, body: str, link: Optional[str] = None) -> Dict[str, Any]:
        """Send a notification through this channel."""
        pass


class WebPushChannel(NotificationChannel):
    async def send(self, user: User, title: str, body: str, link: Optional[str] = None) -> Dict[str, Any]:
        """Send browser Web Push via pywebpush with VAPID credentials."""
        if not user.push_subscription:
            return {"status": "skipped", "reason": "no_subscription"}

        try:
            from pywebpush import webpush, WebPushException

            payload = json.dumps({
                "title": title,
                "body": body,
                "url": link or "/",
                "icon": "/icons/icon-192x192.png",
                "badge": "/icons/badge-72x72.png",
            })

            webpush(
                subscription_info=user.push_subscription,
                data=payload,
                vapid_private_key=settings.VAPID_PRIVATE_KEY,
                vapid_claims={"sub": f"mailto:{settings.VAPID_CLAIMS_EMAIL}"},
                ttl=3600,
            )
            return {"status": "sent", "channel": "web_push"}
        except Exception as e:
            # Web push failure shouldn't crash notification dispatch
            return {"status": "failed", "channel": "web_push", "error": str(e)}


class SMSStubChannel(NotificationChannel):
    async def send(self, user: User, title: str, body: str, link: Optional[str] = None) -> Dict[str, Any]:
        """Console logging stub for SMS (swappable for Sparrow SMS / Twilio in Nepal)."""
        phone = user.phone or "Unknown"
        print(f"\n[SMS NOTIFICATION DISPATCH] To: {phone} | {title}: {body} (Link: {link})\n", flush=True)
        return {"status": "sent", "channel": "sms_stub", "phone": phone}


class WhatsAppStubChannel(NotificationChannel):
    async def send(self, user: User, title: str, body: str, link: Optional[str] = None) -> Dict[str, Any]:
        """Console logging stub for WhatsApp dispatch."""
        phone = user.phone or "Unknown"
        print(f"\n[WHATSAPP DISPATCH] To: {phone} | {title} - {body}\n", flush=True)
        return {"status": "sent", "channel": "whatsapp_stub", "phone": phone}
