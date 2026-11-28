from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.services.chat_ai import process_chat_message, EMERGENCY_CONTACTS

router = APIRouter(prefix="/chat", tags=["AI Chatbot"])


class ChatMessage(BaseModel):
    role: str = Field(..., description="'user' or 'assistant'")
    content: str = Field(..., min_length=1, max_length=2000)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000, description="User's question or emergency query")
    history: Optional[List[ChatMessage]] = Field(default_factory=list, description="Recent conversation turns")
    language: Optional[str] = Field("auto", description="'en', 'ne', or 'auto'")


class QuickAction(BaseModel):
    label: str
    url: str
    icon: Optional[str] = None


class EmergencyContact(BaseModel):
    name: str
    number: str
    service: str


class ChatResponse(BaseModel):
    reply: str
    suggested_actions: List[QuickAction] = []
    emergency_contacts: List[EmergencyContact] = []
    language_detected: str = "en"
    model_used: str = "SahayogAI-Engine"


class StarterTopic(BaseModel):
    text: str
    icon: str
    category: str


@router.post("", response_model=ChatResponse, status_code=status.HTTP_200_OK)
async def chat_with_ai(
    req: ChatRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Public AI Assistant endpoint for disaster guidance, emergency hotlines,
    incident status tracking, and Sahayog AI platform navigation in English & Nepali.
    """
    history_dicts = [{"role": m.role, "content": m.content} for m in req.history or []]
    result = await process_chat_message(
        message=req.message,
        history=history_dicts,
        db=db,
    )
    return result


@router.get("/starters", response_model=List[StarterTopic])
async def get_starter_prompts():
    """Returns curated starter prompts for quick 1-click inquiries."""
    return [
        {"text": "What to do during rising floodwaters?", "icon": "🌊", "category": "flood"},
        {"text": "Landslide warning signs in the hills", "icon": "⛰️", "category": "landslide"},
        {"text": "Earthquake Drop, Cover, Hold On rules", "icon": "🏢", "category": "earthquake"},
        {"text": "Nepal emergency phone numbers", "icon": "📞", "category": "emergency"},
        {"text": "How do I file an incident report?", "icon": "🚨", "category": "platform"},
        {"text": "How does the Emergency Relief Fund work?", "icon": "❤️", "category": "donation"},
        {"text": "बाढी आउँदा ज्यान कसरी जोगाउने?", "icon": "🇳🇵", "category": "nepali"},
        {"text": "नेपालका आपतकालीन फोन नम्बरहरू के हुन्?", "icon": "🚨", "category": "nepali"},
    ]


@router.get("/contacts", response_model=List[EmergencyContact])
async def get_emergency_contacts():
    """Returns verified national emergency contacts for Nepal."""
    return EMERGENCY_CONTACTS
