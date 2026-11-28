import abc
import json
import logging
import re
import urllib.request
import urllib.error
from typing import Dict, Any, Optional, List

from app.core.config import settings

logger = logging.getLogger(__name__)

NEPALI_DIGITS = {
    '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
    '५': '5', '६': '6', '७': '7', '८': '8', '९': '9'
}

NEPAL_DISTRICTS = [
    "Sunsari", "Morang", "Jhapa", "Sindhupalchok", "Kathmandu", "Lalitpur",
    "Bhaktapur", "Kaski", "Chitwan", "Gorkha", "Dolakha", "Ramechhap",
    "Dhankuta", "Ilam", "Udayapur", "Saptari", "Siraha", "Dhanusha",
    "Mahottari", "Sarlahi", "Rautahat", "Bara", "Parsa", "Makwanpur",
    "Nuwakot", "Rasuwa", "Kavrepalanchok", "Lamjung", "Tanahun", "Syngja"
]

NEPALI_DISTRICT_MAP = {
    "सुनसरी": "Sunsari",
    "मोरङ": "Morang",
    "झापा": "Jhapa",
    "सिन्धुपाल्चोक": "Sindhupalchok",
    "काठमाडौं": "Kathmandu",
    "काठमाडौ": "Kathmandu",
    "ललितपुर": "Lalitpur",
    "भक्तपुर": "Bhaktapur",
    "कास्की": "Kaski",
    "चितवन": "Chitwan",
    "गोरखा": "Gorkha",
    "दोलखा": "Dolakha",
    "रामेछाप": "Ramechhap",
    "धनकुटा": "Dhankuta",
    "इलाम": "Ilam",
    "उदयपुर": "Udayapur",
    "सप्तरी": "Saptari",
    "सिराहा": "Siraha",
    "धनुषा": "Dhanusha",
    "महोत्तरी": "Mahottari",
    "सर्लाही": "Sarlahi",
    "रौतहट": "Rautahat",
    "बारा": "Bara",
    "पर्सा": "Parsa",
    "मकवानपुर": "Makwanpur",
    "नुवाकोट": "Nuwakot",
    "रसुवा": "Rasuwa",
    "काभ्रे": "Kavrepalanchok",
    "इटहरी": "Sunsari",
    "धरान": "Sunsari",
    "विराटनगर": "Morang",
    "दमक": "Jhapa",
    "पोखरा": "Kaski"
}


def normalize_nepali_digits(text: str) -> str:
    """Translate Devanagari numerals to standard Arabic digits."""
    result = []
    for char in text:
        result.append(NEPALI_DIGITS.get(char, char))
    return "".join(result)


class BaseLLMClient(abc.ABC):
    """Abstract interface for Sahayog AI incident text extraction and summarization."""

    @abc.abstractmethod
    def extract_crisis_data(self, text: str) -> Dict[str, Any]:
        """Extract structured crisis entity fields from raw report text."""
        pass


class MockLLMClient(BaseLLMClient):
    """Deterministic, bilingual (Nepali & English) offline NLP heuristic extractor.
    
    Guarantees full system operation for local development, hackathon demos,
    and offline emergency situations without external cloud dependencies.
    """

    def extract_crisis_data(self, text: str) -> Dict[str, Any]:
        raw = text.strip()
        normalized_digits_text = normalize_nepali_digits(raw)
        lower_text = normalized_digits_text.lower()

        # 1. Crisis Type Detection
        crisis_type = "other"
        if any(w in lower_text for w in ["बाढी", "डुबान", "जलमग्न", "नदी कटान", "flood", "flooding", "submerged", "baadhi", "badhi", "duban"]):
            crisis_type = "flood"
        elif any(w in lower_text for w in ["पहिरो", "पहिरोले", "landslide", "mudslide", "rockfall", "pahiro", "pahirole"]):
            crisis_type = "landslide"
        elif any(w in lower_text for w in ["भूकम्प", "कम्पन", "धक्का", "earthquake", "tremor", "aftershock", "bhukampa", "bhuikampa", "kampan"]):
            crisis_type = "earthquake"
        elif any(w in lower_text for w in ["आगलागी", "आगो", "डढेलो", "दावानल", "fire", "blaze", "wildfire", "aaglagi", "aago", "dadhelo"]):
            crisis_type = "fire"
        elif any(w in lower_text for w in ["बिरामी", "घाइते", "औषधि", "अस्पताल", "एम्बुलेन्स", "medical", "injury", "injured", "birami", "ghayite", "aushadhi", "ambulance"]):
            crisis_type = "medical"

        # 2. Immediate Needs Extraction
        needs = []
        if any(w in lower_text for w in ["उद्धार", "फसेका", "फसेको", "डुङ्गा", "हेलिकप्टर", "बचाउ", "rescue", "trapped", "boat", "evacuate", "uddhar", "faseka", "bachau", "dunga"]):
            needs.append("rescue")
        if any(w in lower_text for w in ["खानेपानी", "पिउने पानी", "पानी", "water", "clean water", "drinking", "khanepani", "paani"]):
            needs.append("clean water")
        if any(w in lower_text for w in ["खाना", "खाद्यान्न", "राहत", "भोका", "food", "ration", "rice", "dal", "khana", "khadyanna", "rahat"]):
            needs.append("food")
        if any(w in lower_text for w in ["औषधि", "उपचार", "डक्टर", "पट्टी", "medicine", "first aid", "doctor", "medical", "upachar", "aushadhi", "hospital"]):
            needs.append("medical")
        if any(w in lower_text for w in ["त्रिपाल", "बास", "ओत", "टेन्ट", "कम्बल", "shelter", "tarpaulin", "tent", "blanket", "tripal", "baas", "kambal"]):
            needs.append("shelter")

        # 3. Vulnerable Groups Extraction
        vulnerable = []
        if any(w in lower_text for w in ["बालबालिका", "बच्चा", "शिशु", "नानी", "children", "kids", "infant", "child", "balbalika", "bachha", "shishu", "nani"]):
            vulnerable.append("children")
        if any(w in lower_text for w in ["वृद्ध", "ज्येष्ठ नागरिक", "बुढाबुढी", "हजुरबुबा", "हजुरआमा", "elderly", "seniors", "old age", "briddha", "budhabudhi", "hajurbuba", "hajurama"]):
            vulnerable.append("elderly")
        if any(w in lower_text for w in ["गर्भवती", "सुत्केरी", "गर्भवति", "pregnant", "lactating", "garbhavati", "sutkeri"]):
            vulnerable.append("pregnant")
        if any(w in lower_text for w in ["अपाङ्गता", "अशक्त", "disabled", "handicapped", "apangata", "ashakta"]):
            vulnerable.append("disabled")

        # 4. People Affected Extraction
        people_affected = None
        # Pattern 1: numbers before people/जना/परिवार
        m_people = re.search(r'(\d+)\s*(?:जना|people|persons|individuals|jana|manchhe)', lower_text)
        m_family = re.search(r'(\d+)\s*(?:परिवार|families|household|pariwar)', lower_text)
        if m_people:
            people_affected = int(m_people.group(1))
        elif m_family:
            people_affected = int(m_family.group(1)) * 5  # average family size in Nepal
        else:
            # Fallback regex for isolated number
            m_num = re.search(r'\b(\d{1,4})\b', lower_text)
            if m_num:
                num = int(m_num.group(1))
                if 1 <= num <= 2000 and num not in [100, 101, 102, 2024, 2025, 2026]:
                    people_affected = num

        # 5. District & Location Detection
        detected_district = "Sunsari"
        detected_location = ""
        for nep_name, eng_name in NEPALI_DISTRICT_MAP.items():
            if nep_name in raw:
                detected_district = eng_name
                detected_location = nep_name
                break
        if not detected_location:
            for dist in NEPAL_DISTRICTS:
                if dist.lower() in lower_text:
                    detected_district = dist
                    detected_location = dist
                    break
        if not detected_location:
            city_map = {
                "itahari": ("Sunsari", "Itahari"),
                "dharan": ("Sunsari", "Dharan"),
                "biratnagar": ("Morang", "Biratnagar"),
                "damak": ("Jhapa", "Damak"),
                "pokhara": ("Kaski", "Pokhara"),
                "bharatpur": ("Chitwan", "Bharatpur"),
            }
            for city_key, (dist_val, city_name) in city_map.items():
                if city_key in lower_text:
                    detected_district = dist_val
                    detected_location = city_name
                    break

        # 6. Confidence Scoring
        base_confidence = 0.82
        if len(raw) < 25 or (crisis_type == "other" and not needs):
            # Too short, vague, or unclassified: trigger low confidence / human review
            confidence_score = 0.50
        else:
            if detected_location:
                base_confidence += 0.05
            if crisis_type != "other":
                base_confidence += 0.05
            if people_affected is not None:
                base_confidence += 0.04
            if needs:
                base_confidence += 0.04
            confidence_score = round(min(0.98, max(0.40, base_confidence)), 2)

        # 7. Normalized Summary
        loc_display = detected_location if detected_location else detected_district
        people_str = f"affecting ~{people_affected} people" if people_affected else "affecting local residents"
        needs_str = f"Needs: {', '.join(needs)}" if needs else "Needs assessment required"
        summary = f"{crisis_type.capitalize()} crisis reported in {loc_display}, {people_str}. {needs_str}."

        # 8. Urgency Assessment
        if "rescue" in needs or crisis_type in ["earthquake", "fire"] or (people_affected and people_affected >= 20):
            urgency = "critical"
        elif "medical" in needs or (people_affected and people_affected >= 5):
            urgency = "high"
        elif needs:
            urgency = "medium"
        else:
            urgency = "low"

        return {
            "crisis_type": crisis_type,
            "people_affected": people_affected,
            "immediate_needs": needs,
            "vulnerable_groups": vulnerable,
            "district": detected_district,
            "location_text": detected_location or f"{detected_district}, Nepal",
            "confidence_score": confidence_score,
            "normalized_summary": summary,
            "urgency_level": urgency,
            "model_used": "MockRuleBasedExtractor-v1.0"
        }


class GeminiLLMClient(BaseLLMClient):
    """Google Gemini API client with automatic fallback to MockLLMClient."""

    def __init__(self, api_key: str, model_name: str = "gemini-1.5-flash"):
        self.api_key = api_key
        self.model_name = model_name
        self.fallback_client = MockLLMClient()

    def extract_crisis_data(self, text: str) -> Dict[str, Any]:
        prompt = (
            "You are Sahayog AI, an emergency response intelligence parser for Nepal. "
            "Extract crisis entities from the following citizen report (which may be in Nepali, English, or Romanized Nepali). "
            "Respond ONLY with a valid JSON object with the following exact keys:\n"
            "{\n"
            '  "crisis_type": "flood" | "landslide" | "earthquake" | "fire" | "medical" | "other",\n'
            '  "people_affected": integer or null,\n'
            '  "immediate_needs": ["rescue", "clean water", "food", "medical", "shelter"],\n'
            '  "vulnerable_groups": ["children", "elderly", "pregnant", "disabled"],\n'
            '  "district": string (e.g. "Sunsari", "Morang", "Kathmandu"),\n'
            '  "location_text": string,\n'
            '  "confidence_score": float between 0.0 and 1.0,\n'
            '  "normalized_summary": string (concise 1-2 sentence emergency summary in English),\n'
            '  "urgency_level": "critical" | "high" | "medium" | "low"\n'
            "}\n\n"
            f"Citizen Report:\n\"\"\"{text}\"\"\""
        )

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model_name}:generateContent?key={self.api_key}"
        payload = {
            "contents": [{
                "parts": [{"text": prompt}]
            }],
            "generationConfig": {
                "response_mime_type": "application/json",
                "temperature": 0.1
            }
        }

        try:
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=10) as response:
                res_body = response.read().decode("utf-8")
                data = json.loads(res_body)
                raw_json = data["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(raw_json)
                parsed["model_used"] = f"GoogleGemini-{self.model_name}"
                return parsed
        except Exception as exc:
            logger.warning(f"Gemini API extraction failed ({exc}), falling back to deterministic extractor.")
            fallback_res = self.fallback_client.extract_crisis_data(text)
            fallback_res["model_used"] = "MockRuleBasedExtractor (Gemini-Fallback)"
            return fallback_res


def get_llm_client() -> BaseLLMClient:
    """Factory to acquire the active LLM client based on configuration."""
    api_key = settings.GEMINI_API_KEY or settings.LLM_API_KEY
    if settings.AI_MODE != "demo" and api_key:
        return GeminiLLMClient(api_key=api_key, model_name=settings.LLM_MODEL)
    return MockLLMClient()
