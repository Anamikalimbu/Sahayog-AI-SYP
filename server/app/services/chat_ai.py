import json
import logging
import re
import urllib.request
import urllib.error
from typing import Dict, Any, List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.incident import Incident

logger = logging.getLogger(__name__)

# Standard Emergency Contacts for Nepal
EMERGENCY_CONTACTS = [
    {"name": "Nepal Police (नेपाल प्रहरी)", "number": "100", "service": "Police & Immediate Security"},
    {"name": "Ambulance / Red Cross (एम्बुलेन्स)", "number": "102", "service": "Emergency Medical Transport"},
    {"name": "Fire Brigade (दमकल)", "number": "101", "service": "Fire Rescue & Hazard Extrication"},
    {"name": "Nepal Red Cross Blood & Relief", "number": "1130", "service": "Disaster Relief & Blood Supply"},
    {"name": "Traffic Police (ट्राफिक प्रहरी)", "number": "103", "service": "Highway & Road Obstruction"},
    {"name": "National Child Helpline", "number": "1098", "service": "Child Protection & Vulnerable Support"},
]

# Quick Action Templates
ACTION_REPORT = {"label": "🚨 Report a Crisis Now", "url": "/citizen/report", "icon": "AlertTriangle"}
ACTION_TRACK = {"label": "🔍 Track Incident Status", "url": "/citizen/track", "icon": "Search"}
ACTION_FUND = {"label": "❤️ Emergency Relief Fund", "url": "/fund", "icon": "HeartHandshake"}
ACTION_MAP = {"label": "🗺️ Live Crisis Map & Alerts", "url": "/alerts", "icon": "MapPin"}
ACTION_VOLUNTEER = {"label": "🤝 Join Volunteer Corps", "url": "/volunteer", "icon": "CheckSquare"}


def detect_language(text: str) -> str:
    """Detect whether text is predominantly Devanagari (Nepali) or English/Romanized."""
    devanagari_chars = sum(1 for c in text if '\u0900' <= c <= '\u097F')
    total_chars = max(1, sum(1 for c in text if not c.isspace()))
    if devanagari_chars / total_chars > 0.2:
        return "ne"
    return "en"


async def check_incident_query(text: str, db: AsyncSession) -> Optional[Dict[str, Any]]:
    """Checks if the user's message references a public incident ID (e.g. SG-0001)."""
    match = re.search(r'\b(SG-\d{4})\b', text, re.IGNORECASE)
    if not match:
        return None
    public_id = match.group(1).upper()
    stmt = select(Incident).where(Incident.public_id == public_id)
    res = await db.execute(stmt)
    inc = res.scalar_one_or_none()
    if not inc:
        return {
            "found": False,
            "public_id": public_id,
            "message": f"I checked our crisis database for **{public_id}**, but could not find an incident with that reference ID. Please double-check the code or submit a fresh report."
        }

    return {
        "found": True,
        "public_id": inc.public_id,
        "title": inc.title,
        "status": inc.status,
        "verification_state": inc.verification_state,
        "location": inc.location_text or "Location not specified",
        "priority_score": inc.priority_score,
        "crisis_type": inc.crisis_type,
        "people_affected": inc.people_affected or 0,
    }


class OfflineCrisisChatEngine:
    """Intelligent, bilingual (Nepali & English) offline knowledge base engine for disaster
    survival, medical first aid, emergency contacts, and Sahayog AI platform guidance.
    """

    def generate_reply(self, message: str, history: List[Dict[str, str]], incident_info: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        raw = message.strip()
        lower = raw.lower()
        lang = detect_language(raw)

        # 1. If incident status was queried
        if incident_info:
            if not incident_info["found"]:
                return {
                    "reply": incident_info["message"],
                    "suggested_actions": [ACTION_TRACK, ACTION_REPORT],
                    "emergency_contacts": [],
                    "language_detected": lang,
                    "model_used": "OfflineKnowledgeEngine-NepalCrisis"
                }
            
            status_badge = incident_info["status"].upper()
            verif_badge = "Verified by Response Coordinator ✅" if incident_info.get("verification_state") == "verified" else f"{incident_info.get('verification_state', 'unverified').capitalize()} ⏳"
            reply_en = (
                f"### 📋 Incident Record: **{incident_info['public_id']}**\n\n"
                f"- **Title**: {incident_info['title']}\n"
                f"- **Crisis Type**: {incident_info['crisis_type'].capitalize()}\n"
                f"- **Status**: `{status_badge}`\n"
                f"- **Verification**: {verif_badge}\n"
                f"- **Location**: {incident_info['location']}\n"
                f"- **Estimated Affected**: {incident_info['people_affected']} people\n"
                f"- **Priority Score**: `{incident_info['priority_score']:.1f} / 100`\n\n"
                f"You can view live maps and responder updates on the tracking portal."
            )
            return {
                "reply": reply_en,
                "suggested_actions": [
                    {"label": f"View {incident_info['public_id']} Details", "url": f"/citizen/track", "icon": "Search"},
                    ACTION_MAP
                ],
                "emergency_contacts": [],
                "language_detected": lang,
                "model_used": "OfflineKnowledgeEngine-NepalCrisis"
            }

        # 2. Emergency numbers inquiry
        if any(w in lower for w in ["number", "phone", "contact", "call", "hotline", "police", "ambulance", "number haru", "सम्पर्क", "फोन", "प्रहरी", "एम्बुलेन्स", "दमकल"]):
            if lang == "ne":
                reply = (
                    "### 🚨 नेपाल आपतकालीन सम्पर्क नम्बरहरू (Emergency Hotlines)\n\n"
                    "कुनै पनि जीवन जोखिमको अवस्थामा तुरुन्त तलका नम्बरहरूमा सम्पर्क गर्नुहोस्:\n\n"
                    "- 👮 **नेपाल प्रहरी (Nepal Police)**: **१०० (100)**\n"
                    "- 🚑 **एम्बुलेन्स (Ambulance Service)**: **१०२ (102)**\n"
                    "- 🚒 **दमकल / फायर ब्रिगेड (Fire Brigade)**: **१०१ (101)**\n"
                    "- 🩸 **नेपाल रेडक्रस रक्तसञ्चार र विपद् सहायता**: **११३० (1130)**\n"
                    "- 🚦 **ट्राफिक प्रहरी (राजमार्ग अवरोध)**: **१०३ (103)**\n"
                    "- 👶 **बाल हेल्पलाइन**: **१०९८ (1098)**\n\n"
                    "*सहयोग एआई समुदाय आधारित समन्वय प्लेटफर्म हो। प्रत्यक्ष जीवन उद्धारका लागि सरकारी सुरक्षा निकायलाई पहिलो प्राथमिकता दिनुहोस्।*"
                )
            else:
                reply = (
                    "### 🚨 Nepal Official Emergency Hotlines\n\n"
                    "If you or someone around you is in immediate danger, dial these national emergency hotlines directly:\n\n"
                    "- 👮 **Nepal Police**: **100** (Nationwide emergency police dispatch)\n"
                    "- 🚑 **Ambulance Service**: **102** (Medical emergency transport)\n"
                    "- 🚒 **Fire Brigade / Damkal**: **101** (Fire containment and rescue)\n"
                    "- 🩸 **Nepal Red Cross (NRCS)**: **1130** (Blood bank & disaster relief)\n"
                    "- 🚦 **Traffic Police**: **103** (Highway and road blockage info)\n"
                    "- 👶 **National Child Helpline**: **1098** (Child protection)\n\n"
                    "*Sahayog AI coordinates community reports and resources. For armed forces air evacuation or armed police, prioritize dialing 100 or 102.*"
                )
            return {
                "reply": reply,
                "suggested_actions": [ACTION_REPORT, ACTION_MAP],
                "emergency_contacts": EMERGENCY_CONTACTS,
                "language_detected": lang,
                "model_used": "OfflineKnowledgeEngine-NepalCrisis"
            }

        # 3. Flood (बाढी / डुबान) Safety SOP
        if any(w in lower for w in ["flood", "flooding", "submerged", "river", "water level", "kosha", "rapti", "baadhi", "badhi", "duban", "बाढी", "डुबान", "जलमग्न", "नदी"]):
            if lang == "ne":
                reply = (
                    "### 🌊 बाढी तथा डुबान सुरक्षा निर्देशिका (Flood Safety SOP)\n\n"
                    "नदीको सतह बढेको वा डुबान भएको अवस्थामा तुरुन्त यी उपायहरू अपनाउनुहोस्:\n\n"
                    "1. ⛰️ **उच्च स्थानमा जानुहोस्**: नजिकैको पक्की घरको माथिल्लो तला, सामुदायिक भवन वा अग्लो डाँडामा तुरुन्त सर्नुहोस्।\n"
                    "2. ⚠️ **बगिरहेको पानीमा नहिँड्नुहोस्**: ६ इन्च गहिरो तीव्र गतिमा बग्ने पानीले मानिसलाई लडाउन सक्छ। गाडी वा मोटरसाइकलबाट पानी तर्ने प्रयास नगर्नुहोस्।\n"
                    "3. 🔌 **विद्युत मुख्य स्विच बन्द गर्नुहोस्**: करेन्ट लाग्ने जोखिमबाट बच्न घरको मेन स्विच तुरुन्त काट्नुहोस्।\n"
                    "4. 💧 **सुरक्षित पिउने पानी**: बाढीको पानी दूषित हुने भएकाले उमालेको वा पियुष/वाटर प्यूरिफायर प्रयोग गरिएको पानी मात्र पिउनुहोस्।\n"
                    "5. 🎒 **आपतकालीन झोला (Go-Bag)**: नागरिकता, औषधि, टर्चलाइट, पावरबैंक, र हल्का ओभानो कपडा साथमा राख्नुहोस्।\n\n"
                    "सहयोग एआई मार्फत तुरुन्त **संकट रिपोर्ट (Report Crisis)** दर्ता गर्नुहोस् ताकि स्थानीय स्वयंसेवक र राहत टोली परिचालन हुन सकोस्।"
                )
            else:
                reply = (
                    "### 🌊 Flood Survival & Evacuation Protocols (Nepal)\n\n"
                    "If you are threatened by rising riverwaters or inundated settlements, take these urgent steps:\n\n"
                    "1. ⛰️ **Move to High Ground Immediately**: Evacuate low-lying riverbank settlements to multi-story concrete structures, elevated schools, or designated high ridges.\n"
                    "2. ⚠️ **Never Walk or Drive Through Moving Water**: Just 15 cm (6 inches) of rapid water can sweep an adult off their feet; 30 cm can float small vehicles.\n"
                    "3. 🔌 **Isolate Electrical Power**: Turn off your main circuit breaker before water breaches the threshold to prevent fatal electrocution.\n"
                    "4. 💧 **Prevent Waterborne Illness**: Never drink raw floodwater. Use chlorine drops (Piyush) or boil water for at least 3 minutes before consuming.\n"
                    "5. 🎒 **Secure Emergency Go-Bag**: Keep identification documents, prescribed medications, dry rations, high-lumen flashlights, and charged power banks in sealed waterproof bags.\n\n"
                    "Report your coordinates on Sahayog AI so response coordinators can dispatch boats, food packets, and life vests."
                )
            return {
                "reply": reply,
                "suggested_actions": [ACTION_REPORT, ACTION_MAP, ACTION_FUND],
                "emergency_contacts": [EMERGENCY_CONTACTS[0], EMERGENCY_CONTACTS[1]],
                "language_detected": lang,
                "model_used": "OfflineKnowledgeEngine-NepalCrisis"
            }

        # 4. Landslide (पहिरो) Safety SOP
        if any(w in lower for w in ["landslide", "mudslide", "rockfall", "slope", "debris", "pahiro", "pahirole", "पहिरो", "ढिस्को", "चट्टान"]):
            if lang == "ne":
                reply = (
                    "### ⛰️ पहिरो सुरक्षा तथा सतर्कता (Landslide Safety SOP)\n\n"
                    "भिरालो जमिन वा पहाडी भेगमा पहिरोको जोखिम हुँदा अपनाउनुपर्ने उपायहरू:\n\n"
                    "1. 👂 **पूर्वसंकेतहरूमा ध्यान दिनुहोस्**: जमिनमा नयाँ धाँजा फाट्नु, रुख वा बिजुलीका पोलहरू ढल्कनु, वा मुहानको पानी धमिलो हुनु पहिरोको पूर्वलक्षण हुन्।\n"
                    "2. 🏃 **सीधा तल नभाग्नुहोस्**: पहिरोको दिशाबाट छड्के (साइडतिर) अग्लो र कडा जमिनतर्फ भाग्नुहोस्, पहिरोको खहरे वा बाटोमा नबस्नुहोस्।\n"
                    "3. 🌧️ **रातिको समयमा सतर्कता**: भारी वर्षा भइरहेको रातमा भिरालो ठाउँमा नसुत्नुहोस्; सुरक्षित छिमेकी वा सामुदायिक भवनमा बास बस्नुहोस्।\n"
                    "4. 🚫 **पुल र पहिरोग्रस्त सडक पार नगर्नुहोस्**: पहिरो रोकिएको जस्तो लागे पनि दोस्रो पटक ठूलो ढिस्को खस्न सक्छ।\n\n"
                    "पहिरोले सडक वा बस्ती थुनिएमा तुरुन्त तलको बटन थिचेर रिपोर्ट गर्नुहोस्।"
                )
            else:
                reply = (
                    "### ⛰️ Landslide & Debris Flow Precautions (Nepal Hills)\n\n"
                    "For residents and travelers in hilly corridors (e.g. Koshi, Narayanghat-Mugling, Sindhupalchok):\n\n"
                    "1. 👂 **Recognize Warning Signs**: Watch for fresh soil fissures, sudden tilting of utility poles or trees, jamming doors/windows, or stream water turning suddenly muddy.\n"
                    "2. 🏃 **Evacuate Perpendicularly**: Never flee straight down the slide path. Run sideways, perpendicular to the flow of mud and rock toward solid bedrock.\n"
                    "3. 🌧️ **Relocate During Heavy Rain**: Do not sleep in rooms facing an unstable slope during torrential monsoon downpours. Shift to ward relief shelters.\n"
                    "4. ⚠️ **Beware of Secondary Slides**: The toe of a landslide often experiences secondary collapses hours or days after the initial slide.\n\n"
                    "File a quick crisis report on Sahayog AI so heavy equipment and emergency excavator teams can be mobilized."
                )
            return {
                "reply": reply,
                "suggested_actions": [ACTION_REPORT, ACTION_MAP],
                "emergency_contacts": [EMERGENCY_CONTACTS[0], EMERGENCY_CONTACTS[4]],
                "language_detected": lang,
                "model_used": "OfflineKnowledgeEngine-NepalCrisis"
            }

        # 5. Earthquake (भूकम्प) Safety SOP
        if any(w in lower for w in ["earthquake", "tremor", "aftershock", "quake", "bhukampa", "bhuikampa", "भूकम्प", "कम्पन", "धक्का"]):
            if lang == "ne":
                reply = (
                    "### 🏢 भूकम्प सुरक्षा नियम (Earthquake Safety Protocol)\n\n"
                    "भूकम्पको धक्का महसुस हुँदा:\n\n"
                    "1. 🛡️ **Drop, Cover, and Hold On (घुँडा टेक्नुहोस्, ओत लाग्नुहोस्, समात्नुहोस्)**: बलियो टेबल वा खाटमुनि टाउको र घाँटी छोपेर बस्नुहोस्।\n"
                    "2. 🚪 **हतारिएर बाहिर नदौडिनुहोस्**: घरभित्र हुनुहुन्छ भने भूकम्प रोकिएपछि मात्र सुरक्षित बाहिर निस्कनुहोस्। झ्याल र ऐनाबाट टाढा रहनुहोस्।\n"
                    "3. 🚫 **लिफ्टको प्रयोग नगर्नुहोस्**: सिँढी प्रयोग गर्नुहोस्। खुला ठाउँमा पुगेपछि बिजुलीको तार र अग्ला भवनबाट टाढा रहनुहोस्।\n"
                    "4. 🔄 **पराकम्पन (Aftershocks)**: मुख्य धक्कापछि साना धक्काहरू आउन सक्छन्, चर्केका कमजोर भवनभित्र नपस्नुहोस्।\n\n"
                    "घाइते वा फसेका मानिसहरूको उद्धारका लागि तत्काल एम्बुलेन्स (१०२) वा प्रहरी (१००) मा कल गर्नुहोस् र सहयोग एआईमा रिपोर्ट गर्नुहोस्।"
                )
            else:
                reply = (
                    "### 🏢 Earthquake Response Protocol (Nepal)\n\n"
                    "During active seismic tremors and aftershocks:\n\n"
                    "1. 🛡️ **Drop, Cover, and Hold On**: Drop to your hands and knees, take cover under a sturdy wooden or steel desk, and protect your head/neck with your arms.\n"
                    "2. 🚪 **Do Not Rush to Exit During Shaking**: Falling bricks, glass, and exterior masonry cause the highest casualty rate. Stay indoors until shaking stops.\n"
                    "3. 🚫 **Never Use Elevators**: Always use reinforced stairwells. Once outside, assemble in designated open grounds (tundikhel, school sports fields) away from overhead cables.\n"
                    "4. 🔄 **Prepare for Aftershocks**: Never re-enter cracked or red-tagged buildings without municipal engineer inspection.\n\n"
                    "Submit an emergency rescue request on Sahayog AI to dispatch search and rescue volunteers."
                )
            return {
                "reply": reply,
                "suggested_actions": [ACTION_REPORT, ACTION_TRACK],
                "emergency_contacts": [EMERGENCY_CONTACTS[0], EMERGENCY_CONTACTS[1]],
                "language_detected": lang,
                "model_used": "OfflineKnowledgeEngine-NepalCrisis"
            }

        # 6. Fire (आगलागी) Safety
        if any(w in lower for w in ["fire", "blaze", "wildfire", "smoke", "burn", "aaglagi", "aago", "dadhelo", "आगलागी", "आगो", "डढेलो", "धुवाँ"]):
            if lang == "ne":
                reply = (
                    "### 🔥 आगलागी सुरक्षा निर्देशिका (Fire Safety SOP)\n\n"
                    "1. 🚒 **तुरुन्त दमकल (१०१) मा फोन गर्नुहोस्**।\n"
                    "2. 💨 **धुवाँबाट बच्न निहुरिएर घस्रिनुहोस्**: धुवाँ र तातो हावा माथि जाने भएकाले भुइँनजिकको हावा सफा हुन्छ।\n"
                    "3. 🚪 **ढोका खोल्नुअघि छाम्नुहोस्**: ढोकाको ह्यान्डल तातो छ भने नखोल्नुहोस्, अर्को निकास खोज्नुहोस्।\n"
                    "4. 🧯 **लुगामा आगो लागेमा**: रोकिनुहोस् (Stop), भुइँमा ढल्नुहोस् (Drop), र पल्टिँदै गुड्नुहोस् (Roll)।\n"
                    "5. 💧 **पोलेको ठाउँमा**: चिसो धाराको पानी १०-१५ मिनेट बगाउनुहोस्। टुथपेस्ट वा घिउ नलगाउनुहोस्।"
                )
            else:
                reply = (
                    "### 🔥 Fire Evacuation & Burn First Aid\n\n"
                    "1. 🚒 **Call Fire Brigade (101)** immediately.\n"
                    "2. 💨 **Crawl Low Under Smoke**: Smoke and superheated gases rise to the ceiling; breathable oxygen remains 30-60 cm from the floor.\n"
                    "3. 🚪 **Check Doors Before Opening**: Use the back of your hand to feel the door. If hot, do not open; use an alternate secondary escape route.\n"
                    "4. 🧯 **Stop, Drop, and Roll**: If clothes catch fire, immediately cover your face with hands and roll on the ground.\n"
                    "5. 💧 **Burn First Aid**: Flush thermal burns under cool running water for 15 minutes. Do not apply toothpaste, turmeric, or butter."
                )
            return {
                "reply": reply,
                "suggested_actions": [ACTION_REPORT],
                "emergency_contacts": [EMERGENCY_CONTACTS[2], EMERGENCY_CONTACTS[1]],
                "language_detected": lang,
                "model_used": "OfflineKnowledgeEngine-NepalCrisis"
            }

        # 7. How to Report an Incident on Sahayog AI
        if any(w in lower for w in ["how to report", "report crisis", "file incident", "submit report", "kasari report garne", "कसरी रिपोर्ट", "रिपोर्ट कसरी", "घटना दर्ता"]):
            if lang == "ne":
                reply = (
                    "### 📝 सहयोग एआईमा संकट रिपोर्ट गर्ने तरिका\n\n"
                    "तपाईंले केही मिनेटमै सजिलै संकट रिपोर्ट गर्न सक्नुहुन्छ:\n\n"
                    "1. माथिको **'Report Crisis'** बटन थिच्नुहोस् वा सिधै `/citizen/report` मा जानुहोस्।\n"
                    "2. **संकट प्रकार** छान्नुहोस् (बाढी, पहिरो, भूकम्प, आगलागी, आदि)।\n"
                    "3. **स्थान विवरण**: आफ्नो जीपीएस स्थान (GPS Pin) राख्नुहोस् वा ठाउँको नाम लेख्नुहोस् (जस्तै: चतरा, वडा नं ४, सुनसरी)।\n"
                    "4. **प्रभावित संख्या र तत्काल आवश्यकता**: उद्धार, खाना, पिउने पानी वा औषधिको विवरण दिनुहोस्।\n"
                    "5. **फोटो अपलोड**: घटनास्थलको फोटो जोड्नुहोस् (इन्टरनेट नभए पनि अफलाइन सेभ हुन्छ)।\n"
                    "6. रिपोर्ट बुझाइसकेपछि तपाईंलाई एउटा **ट्र्याकिङ कोड (जस्तै SG-0012)** प्राप्त हुनेछ, जसबाट स्थितिको अनुगमन गर्न सकिन्छ।"
                )
            else:
                reply = (
                    "### 📝 How to Report a Crisis on Sahayog AI\n\n"
                    "Reporting an incident takes less than 2 minutes:\n\n"
                    "1. Click the **'Report a Crisis Now'** button below or visit `/citizen/report`.\n"
                    "2. Select the **Crisis Type** (Flood, Landslide, Earthquake, Fire, Medical, etc.).\n"
                    "3. Enter the **Location**: Use current GPS location or specify ward, landmark, and district (e.g. Chatara Ward 4, Sunsari).\n"
                    "4. Estimate **People Affected** and specify immediate needs (e.g., rescue boat, dry food, clean drinking water).\n"
                    "5. **Upload Photos**: Attach clear field photos (EXIF GPS is sanitized automatically).\n"
                    "6. Submit! You will receive a unique tracking token (e.g., **SG-0015**) to monitor coordinator verification and volunteer dispatch in real-time.\n\n"
                    "*Note: If your internet disconnects, the report is saved safely in your offline queue and syncs as soon as connection restores.*"
                )
            return {
                "reply": reply,
                "suggested_actions": [ACTION_REPORT, ACTION_TRACK],
                "emergency_contacts": [],
                "language_detected": lang,
                "model_used": "OfflineKnowledgeEngine-NepalCrisis"
            }

        # 8. Relief Fund / Donations inquiry
        if any(w in lower for w in ["donate", "donation", "relief fund", "fund", "esewa", "khalti", "sahayog fund", "दान", "सहयोग कोष", "पैसा"]):
            if lang == "ne":
                reply = (
                    "### ❤️ सहयोग आपतकालीन राहत कोष (Relief Fund)\n\n"
                    "सहयोग एआई विपद् राहत कोष १००% पारदर्शी र समुदाय-केन्द्रित छ:\n\n"
                    "- 💳 **eSewa र Khalti**: डिजिटल वालेट वा बैंकिङ मार्फत तत्काल राहत रकम सहयोग गर्न सकिन्छ।\n"
                    "- 🔍 **पारदर्शिता लेजर (Audit Trail)**: प्रत्येक दान गरिएको रकम कुन राहत सामग्री (जस्तै: पानी, औषधि, टेन्ट) खरिद गर्न खर्च भयो, सार्वजनिक लेजरमा हेर्न सकिन्छ।\n"
                    "- 📜 **कर छुट र रसिद**: सफल भुक्तानीपछि तुरुन्त डिजिटल कर रसिद र दान प्रमाणपत्र डाउनलोड गर्न सकिन्छ।\n\n"
                    "दान गर्न तलको **'Emergency Relief Fund'** बटन थिच्नुहोस्।"
                )
            else:
                reply = (
                    "### ❤️ Sahayog Emergency Relief Fund & Transparency\n\n"
                    "Our emergency relief fund provides direct, accountable humanitarian assistance for Nepal disasters:\n\n"
                    "- 💳 **eSewa & Khalti Integration**: Seamless digital payments with mock sandbox and live merchant gateway verification.\n"
                    "- 🔍 **100% Transparent Financial Ledger**: Every rupee disbursed for rescue boats, medical kits, and blankets is tracked via an immutable audit trail.\n"
                    "- 📄 **Instant Tax Receipts**: Download your official donation receipt immediately upon verification.\n\n"
                    "Click below to make an emergency relief contribution."
                )
            return {
                "reply": reply,
                "suggested_actions": [ACTION_FUND, ACTION_MAP],
                "emergency_contacts": [],
                "language_detected": lang,
                "model_used": "OfflineKnowledgeEngine-NepalCrisis"
            }

        # 9. Volunteering inquiry
        if any(w in lower for w in ["volunteer", "join", "help", "swayamsewak", "स्वयंसेवक", "सहयोग गर्न", "सहयोगी"]):
            if lang == "ne":
                reply = (
                    "### 🤝 विपद् स्वयंसेवकका रूपमा जोडिनुहोस् (Volunteer Corps)\n\n"
                    "समुदायको जीवन रक्षाका लागि स्वयंसेवकहरू हाम्रो अग्रपंक्तिका सिपाही हुन्:\n\n"
                    "1. **दर्ता**: `/register` मा 'Volunteer' भूमिका छानेर आफ्नो सीप (जस्तै: प्राथमिक उपचार, खोज तथा उद्धार, पौडी, ड्राइभिङ) उल्लेख गर्नुहोस्।\n"
                    "2. **मिसन अलर्ट**: आफ्नो क्षेत्रमा संकट पर्दा प्रत्यक्ष कार्य (Task) म्याचिङ सूचना प्राप्त गर्नुहोस्।\n"
                    "3. **एआई सुरक्षा प्रोटोकल**: प्रत्येक मिसनका लागि एआई सुरक्षा चेकलिस्ट र एसओपी (SOP) उपलब्ध गराइन्छ।\n\n"
                    "स्वयंसेवक पोर्टल खोल्न तलको बटन थिच्नुहोस्।"
                )
            else:
                reply = (
                    "### 🤝 Join the Sahayog Emergency Volunteer Corps\n\n"
                    "Community volunteers are the backbone of rapid crisis response in Nepal:\n\n"
                    "1. **Register**: Sign up at `/register` as a Volunteer, specifying your vehicle (Motorcycle, 4WD Truck, Boat) and skills (First Aid, Search & Rescue, Logistics, Debris Clearing).\n"
                    "2. **Smart Dispatch**: Receive algorithmic dispatch alerts tailored to your proximity and standby readiness.\n"
                    "3. **AI Field Protocols**: Access crisis-specific safety precautions, gear checklists, and turn-by-turn navigation on your mobile mission dashboard.\n\n"
                    "Join the volunteer mission dashboard below."
                )
            return {
                "reply": reply,
                "suggested_actions": [ACTION_VOLUNTEER, ACTION_REPORT],
                "emergency_contacts": [],
                "language_detected": lang,
                "model_used": "OfflineKnowledgeEngine-NepalCrisis"
            }

        # 10. Greetings & General Assistance (Namaste / Hello)
        if any(w in lower for w in ["hello", "hi", "hey", "namaste", "namaskar", "k chha", "नमस्ते", "नमस्कार", "के छ"]):
            if lang == "ne":
                reply = (
                    "### 🙏 नमस्ते! म सहयोग एआई (Sahayog AI) संकट सहायक हुँ।\n\n"
                    "म नेपालका समुदायहरूलाई विपद्को समयमा छिटो, सही र भरपर्दो सहयोग पुर्याउन मद्दत गर्दछु। म तपाईंलाई यी कुराहरूमा सहायता गर्न सक्छु:\n\n"
                    "- 🚨 **संकट रिपोर्ट दर्ता गर्न** (बाढी, पहिरो, भूकम्प, आगलागी)\n"
                    "- 📞 **नेपालका आपतकालीन फोन नम्बरहरू** (प्रहरी १००, एम्बुलेन्स १०२)\n"
                    "- ⛑️ **प्राथमिक उपचार र विपद् सुरक्षा उपायहरू (SOPs)**\n"
                    "- 🔍 **दर्ता भएको रिपोर्टको अवस्था ट्र्याक गर्न** (जस्तै: SG-0001 को स्थिति)\n"
                    "- ❤️ **आपतकालीन राहत कोषमा दान गर्न**\n\n"
                    "तपाईंलाई अहिले कस्तो सहयोग चाहिएको छ?"
                )
            else:
                reply = (
                    "### 🙏 Namaste! I am the Sahayog Crisis AI Assistant.\n\n"
                    "I provide real-time crisis intelligence and disaster guidance for communities across Nepal. How can I assist you today?\n\n"
                    "- 🚨 **Report an Incident**: Step-by-step guidance to file crisis reports.\n"
                    "- 📞 **Emergency Numbers**: Instant dial codes for Nepal Police (100), Ambulance (102), Fire (101).\n"
                    "- ⛑️ **Survival & Safety SOPs**: Actionable protocols for Floods, Landslides, Earthquakes, and Fires.\n"
                    "- 🔍 **Track Incident Status**: Ask about any tracking reference (e.g. *\"What is the status of SG-0001?\"*).\n"
                    "- ❤️ **Emergency Relief Fund**: Transparent digital donations via eSewa and Khalti.\n\n"
                    "Select a quick topic below or type your question in English or नेपाली."
                )
            return {
                "reply": reply,
                "suggested_actions": [ACTION_REPORT, ACTION_TRACK, ACTION_FUND, ACTION_MAP],
                "emergency_contacts": [EMERGENCY_CONTACTS[0], EMERGENCY_CONTACTS[1]],
                "language_detected": lang,
                "model_used": "OfflineKnowledgeEngine-NepalCrisis"
            }

        # Default fallback response
        if lang == "ne":
            reply = (
                "म तपाईंको प्रश्न बुझ्दैछु। नेपालको विपद् व्यवस्थापन र संकट समन्वयका सन्दर्भमा म तपाईंलाई तुरुन्त सहायता गर्न सक्छु:\n\n"
                "- यदि तपाईं विपद्‌मा पर्नुभएको छ भने कृपया तुरुन्त **नेपाल प्रहरी १००** वा **एम्बुलेन्स १०२** मा फोन गर्नुहोस्।\n"
                "- नयाँ घटना विवरण पठाउन **'Report a Crisis Now'** बटन प्रयोग गर्नुहोस्।\n"
                "- यदि तपाईंसँग कुनै रिपोर्टको ट्र्याकिङ कोड छ भने (जस्तै **SG-0001**), मलाई कोड दिनुहोस् म तुरुन्त स्थिति जाँच्नेछु।"
            )
        else:
            reply = (
                "I am listening. In a disaster situation in Nepal, safety and immediate coordination are top priorities:\n\n"
                "- **Life-Threatening Danger**: Dial **Nepal Police (100)** or **Ambulance (102)** immediately.\n"
                "- **File a Disaster Report**: Click **'Report a Crisis Now'** below to trigger coordinator review and volunteer dispatch.\n"
                "- **Track Your Incident**: Send me your tracking reference (e.g., *\"What is the status of SG-0001?\"*) for an instant update.\n"
                "- **Safety & SOP Guidelines**: Ask about survival advice for Floods, Landslides, Earthquakes, or Fires."
            )
        return {
            "reply": reply,
            "suggested_actions": [ACTION_REPORT, ACTION_TRACK, ACTION_MAP],
            "emergency_contacts": [EMERGENCY_CONTACTS[0], EMERGENCY_CONTACTS[1]],
            "language_detected": lang,
            "model_used": "OfflineKnowledgeEngine-NepalCrisis"
        }


class GeminiCrisisChatEngine:
    """Cloud LLM engine with prompt engineering tailored to Nepal disaster response,
    with automatic fallback to OfflineCrisisChatEngine.
    """

    def __init__(self, api_key: str, model_name: str = "gemini-1.5-flash"):
        self.api_key = api_key
        self.model_name = model_name
        self.offline_engine = OfflineCrisisChatEngine()

    def generate_reply(self, message: str, history: List[Dict[str, str]], incident_info: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        # If incident query was matched directly from DB, let offline engine format the verified DB data
        if incident_info:
            return self.offline_engine.generate_reply(message, history, incident_info)

        lang = detect_language(message)

        # Build prompt with system persona and conversation history
        system_context = (
            "You are 'Sahayog AI Assistant' (सहयोग एआई), an intelligent emergency crisis assistant for Nepal. "
            "You provide accurate, calm, highly actionable survival advice, Nepal emergency hotlines, and platform guidance. "
            "Key facts:\n"
            "- Emergency numbers: Nepal Police: 100, Ambulance: 102, Fire: 101, Nepal Red Cross: 1130, Traffic: 103, Child Helpline: 1098.\n"
            "- Sahayog AI features: Citizen incident reporting, GPS mapping, volunteer dispatch, relief fund with eSewa & Khalti, explainable priority scoring (0-100).\n"
            "- Tone: Empathetic, urgent when life-safety is concerned, practical, concise.\n"
            "- Languages: Fluent in English, Nepali (नेपाली Devanagari), and Romanized Nepali. Respond in the same language the user writes in.\n"
            "- Always prioritize life safety. If a situation seems life-threatening, remind the user to dial 100 or 102.\n"
        )

        chat_contents = []
        # Add system context as user/model pre-amble
        chat_contents.append({"role": "user", "parts": [{"text": system_context}]})
        chat_contents.append({"role": "model", "parts": [{"text": "Understood. I am Sahayog AI Assistant, ready to assist citizens and emergency responders across Nepal in English and Nepali."}]})

        # Append last 6 turns of history
        for turn in history[-6:]:
            role = "user" if turn.get("role") == "user" else "model"
            content = turn.get("content", "").strip()
            if content:
                chat_contents.append({"role": role, "parts": [{"text": content}]})

        # Append latest user message
        chat_contents.append({"role": "user", "parts": [{"text": message}]})

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model_name}:generateContent?key={self.api_key}"
        payload = {
            "contents": chat_contents,
            "generationConfig": {
                "temperature": 0.2,
                "maxOutputTokens": 600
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
                reply_text = data["candidates"][0]["content"]["parts"][0]["text"].strip()

                # Determine context-sensitive actions
                actions = [ACTION_REPORT, ACTION_TRACK]
                if any(w in message.lower() for w in ["fund", "donate", "money", "esewa", "khalti", "दान"]):
                    actions.append(ACTION_FUND)
                if any(w in message.lower() for w in ["map", "alert", "danger", "नक्सा"]):
                    actions.append(ACTION_MAP)

                return {
                    "reply": reply_text,
                    "suggested_actions": actions,
                    "emergency_contacts": [EMERGENCY_CONTACTS[0], EMERGENCY_CONTACTS[1]],
                    "language_detected": lang,
                    "model_used": f"GoogleGemini-{self.model_name}"
                }
        except Exception as exc:
            logger.warning(f"Gemini chat request failed ({exc}); seamlessly falling back to offline knowledge engine.")
            fallback = self.offline_engine.generate_reply(message, history, incident_info)
            fallback["model_used"] = "OfflineKnowledgeEngine (Gemini-Fallback)"
            return fallback


async def process_chat_message(message: str, history: List[Dict[str, str]], db: AsyncSession) -> Dict[str, Any]:
    """Top-level coordinator for AI chat requests."""
    incident_info = await check_incident_query(message, db)
    api_key = settings.GEMINI_API_KEY or settings.LLM_API_KEY

    if settings.AI_MODE != "demo" and api_key:
        engine = GeminiCrisisChatEngine(api_key=api_key, model_name=settings.LLM_MODEL)
    else:
        engine = OfflineCrisisChatEngine()

    return engine.generate_reply(message, history, incident_info)
