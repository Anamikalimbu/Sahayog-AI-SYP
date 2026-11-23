import uuid
from typing import Optional, Dict, Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.notification import Notification
from app.models.user import User
from app.services.notifications.channel import (
    WebPushChannel,
    SMSStubChannel,
    WhatsAppStubChannel,
)

web_push_channel = WebPushChannel()
sms_channel = SMSStubChannel()
whatsapp_channel = WhatsAppStubChannel()


async def dispatch_notification(
    db: AsyncSession,
    user_id: uuid.UUID,
    type: str,
    title: str,
    body: str,
    link: Optional[str] = None
) -> Notification:
    """Create in-app notification row and dispatch via enabled background channels."""
    # 1. Fetch user to get push_subscription & phone
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        return None

    # 2. Dispatch via external channels
    channel_results: Dict[str, Any] = {"in_app": "delivered"}

    if user.push_subscription:
        res = await web_push_channel.send(user, title, body, link)
        channel_results["web_push"] = res

    if user.phone:
        res_sms = await sms_channel.send(user, title, body, link)
        channel_results["sms"] = res_sms

    # 3. Create persistent Notification record
    notification = Notification(
        user_id=user.id,
        type=type,
        title=title,
        body=body,
        link=link,
        is_read=False,
        channel_results=channel_results
    )
    db.add(notification)
    await db.flush()
    return notification
