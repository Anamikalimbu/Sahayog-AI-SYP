import asyncio
import uuid
from datetime import datetime, timezone, timedelta
from sqlalchemy import select
from app.db.session import AsyncSessionLocal, engine
from app.db.base import Base
from app.core.security import get_password_hash
from app.models.user import User, RoleEnum, ApprovalStatusEnum
from app.models.department import Department
from app.models.incident import (
    Incident,
    CrisisTypeEnum,
    IncidentStatusEnum,
    VerificationStateEnum,
    PriorityLabelEnum,
    AIStatusEnum,
)
from app.models.resource import Resource, ResourceTypeEnum, ResourceAvailabilityEnum
from app.models.volunteer import VolunteerProfile
from app.models.task import Task, TaskEvidence, TaskStatusEnum
from app.models.notification import Notification
from app.models.public import Alert, SafetyTip, EmergencyContact
from app.models.fund import (
    ReliefCampaign,
    Donation,
    PaymentEvent,
    FundLedger,
    Disbursement,
    CampaignStatusEnum,
    DonationStatusEnum,
    PaymentProviderEnum,
    DisbursementStatusEnum,
    DisbursementCategoryEnum,
    LedgerEntryTypeEnum,
)
from app.services.fund import setup_fund_ledger_triggers, invalidate_fund_summary_cache
from app.services.incidents import compute_preliminary_score

# 25 Realistic, synthetic verified incidents across Nepali districts for public map & intelligence
DEMO_INCIDENTS = [
    {
        "public_id": "SG-0001",
        "title": "Flash flood breached embankment near Prakashpur bridge",
        "raw_text": "Koshi river water entered Ward 4 settlement after heavy rainfall. About 14 villagers including 4 children are trapped on the primary school roof. Urgent boat rescue and drinking water needed.",
        "crisis_type": "flood",
        "people_affected": 14,
        "immediate_needs": ["rescue", "water", "food", "shelter"],
        "vulnerable_groups": ["children", "elderly"],
        "latitude": 26.8378,
        "longitude": 87.1592,
        "location_text": "Prakashpur Ward 4, Barahakshetra Municipality, Sunsari",
        "district": "Sunsari",
        "contact_phone": "+977-9801234567",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 88.5,
        "priority_label": PriorityLabelEnum.CRITICAL.value,
    },
    {
        "public_id": "SG-0002",
        "title": "Water entering homes in Barahakshetra Ward 4 riverside",
        "raw_text": "Flooding started around 2 PM near Prakashpur. Water is knee deep, families are moving to school roof. Need rescue assistance.",
        "crisis_type": "flood",
        "people_affected": 10,
        "immediate_needs": ["rescue", "shelter"],
        "vulnerable_groups": ["children"],
        "latitude": 26.8390,
        "longitude": 87.1610,
        "location_text": "Near Prakashpur Bridge, Sunsari",
        "district": "Sunsari",
        "contact_phone": "+977-9811223344",
        "status": IncidentStatusEnum.REPORTED.value,
        "verification_state": VerificationStateEnum.NEEDS_REVIEW.value,
        "priority_score": 82.0,
        "priority_label": PriorityLabelEnum.CRITICAL.value,
    },
    {
        "public_id": "SG-0003",
        "title": "Landslide blocking Bhotekoshi highway after heavy downpour",
        "raw_text": "Major debris flow blocked the highway 2 km north of Tatopani. Two transport vehicles stranded. Road completely obstructed.",
        "crisis_type": "landslide",
        "people_affected": 6,
        "immediate_needs": ["rescue", "equipment"],
        "vulnerable_groups": [],
        "latitude": 27.9542,
        "longitude": 85.9421,
        "location_text": "Tatopani, Bhotekoshi Rural Municipality, Sindhupalchok",
        "district": "Sindhupalchok",
        "contact_phone": "+977-9841122334",
        "status": IncidentStatusEnum.IN_PROGRESS.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 67.0,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0004",
        "title": "Elderly clinic flooded, power outage and medicine spoiling",
        "raw_text": "Sub-health post in Biratnagar Ward 12 flooded. 25 elderly patients require temporary evacuation and insulin cooling storage.",
        "crisis_type": "medical",
        "people_affected": 25,
        "immediate_needs": ["medical", "shelter"],
        "vulnerable_groups": ["elderly", "injured"],
        "latitude": 26.4525,
        "longitude": 87.2718,
        "location_text": "Ward 12 Sub-Health Post, Biratnagar, Morang",
        "district": "Morang",
        "contact_phone": "+977-9842233445",
        "status": IncidentStatusEnum.ASSIGNED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 76.5,
        "priority_label": PriorityLabelEnum.CRITICAL.value,
    },
    {
        "public_id": "SG-0005",
        "title": "Settlement water supply line ruptured by soil erosion",
        "raw_text": "Drinking water intake damaged in Dharan Ward 16 hillside. 40 households without drinking water for 24 hours.",
        "crisis_type": "other",
        "people_affected": 120,
        "immediate_needs": ["water"],
        "vulnerable_groups": ["children", "elderly"],
        "latitude": 26.8124,
        "longitude": 87.2834,
        "location_text": "Dharan Ward 16, Sunsari",
        "district": "Sunsari",
        "contact_phone": "+977-9803344556",
        "status": IncidentStatusEnum.RESOLVED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 52.0,
        "priority_label": PriorityLabelEnum.MEDIUM.value,
    },
    {
        "public_id": "SG-0006",
        "title": "Arun river tributary overflow flooding Khandbari lowlands",
        "raw_text": "Sudden surge in tributary stream submerged agricultural land and threatened 8 houses near Khandbari riverbanks.",
        "crisis_type": "flood",
        "people_affected": 35,
        "immediate_needs": ["rescue", "shelter"],
        "vulnerable_groups": ["children", "elderly"],
        "latitude": 27.3744,
        "longitude": 87.2064,
        "location_text": "Khandbari Ward 9, Sankhuwasabha",
        "district": "Sankhuwasabha",
        "contact_phone": "+977-9852033445",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 73.0,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0007",
        "title": "Major mudslide blocking Melamchi-Helambu access corridor",
        "raw_text": "Steep hillside slipped near Timbu, cutting off vehicular access for 3 villages in upper Helambu valley.",
        "crisis_type": "landslide",
        "people_affected": 80,
        "immediate_needs": ["food", "medical", "equipment"],
        "vulnerable_groups": ["elderly"],
        "latitude": 28.0315,
        "longitude": 85.5482,
        "location_text": "Helambu Rural Municipality Ward 2, Sindhupalchok",
        "district": "Sindhupalchok",
        "contact_phone": "+977-9841890123",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 78.0,
        "priority_label": PriorityLabelEnum.CRITICAL.value,
    },
    {
        "public_id": "SG-0008",
        "title": "Urban flash flooding in Kalanki underpass corridor",
        "raw_text": "Severe storm water accumulation blocking traffic and water entering commercial basements.",
        "crisis_type": "flood",
        "people_affected": 45,
        "immediate_needs": ["rescue"],
        "vulnerable_groups": [],
        "latitude": 27.6938,
        "longitude": 85.2816,
        "location_text": "Kalanki Chowk, Kathmandu",
        "district": "Kathmandu",
        "contact_phone": "+977-9801123456",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 64.0,
        "priority_label": PriorityLabelEnum.MEDIUM.value,
    },
    {
        "public_id": "SG-0009",
        "title": "Old timber residential fire in Patan Mangalbazar alley",
        "raw_text": "Fire broke out in traditional courtyard house. 3 families displaced, smoke inhalation victims need first aid.",
        "crisis_type": "fire",
        "people_affected": 18,
        "immediate_needs": ["medical", "shelter"],
        "vulnerable_groups": ["children", "elderly"],
        "latitude": 27.6727,
        "longitude": 85.3260,
        "location_text": "Mangalbazar Ward 16, Lalitpur",
        "district": "Lalitpur",
        "contact_phone": "+977-9841567890",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 79.5,
        "priority_label": PriorityLabelEnum.CRITICAL.value,
    },
    {
        "public_id": "SG-0010",
        "title": "Structural tremor damage to historic masonry in Barpak",
        "raw_text": "Minor seismic tremor cracked foundation walls of 6 stone homes. Families currently sleeping in outdoor plastic tarps.",
        "crisis_type": "earthquake",
        "people_affected": 30,
        "immediate_needs": ["shelter"],
        "vulnerable_groups": ["children"],
        "latitude": 28.2120,
        "longitude": 84.7430,
        "location_text": "Barpak Sulikot Ward 1, Gorkha",
        "district": "Gorkha",
        "contact_phone": "+977-9856012345",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 68.0,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0011",
        "title": "Narayani river swelling threatening Sauraha tourist camps",
        "raw_text": "River water overflowing secondary retention wall. 50 workers and tourists being relocated to higher hotel floors.",
        "crisis_type": "flood",
        "people_affected": 50,
        "immediate_needs": ["rescue", "shelter"],
        "vulnerable_groups": [],
        "latitude": 27.5815,
        "longitude": 84.4930,
        "location_text": "Sauraha Riverside, Chitwan",
        "district": "Chitwan",
        "contact_phone": "+977-9855011223",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 71.0,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0012",
        "title": "Seti river gorge erosion threatening pedestrian bridge approach",
        "raw_text": "Rapid limestone erosion undermined support pillars of suspension footpath in Pokhara Ward 11.",
        "crisis_type": "landslide",
        "people_affected": 15,
        "immediate_needs": ["equipment"],
        "vulnerable_groups": [],
        "latitude": 28.2250,
        "longitude": 83.9920,
        "location_text": "Ranipauwa / Seti Gorge, Pokhara, Kaski",
        "district": "Kaski",
        "contact_phone": "+977-9856033445",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 62.0,
        "priority_label": PriorityLabelEnum.MEDIUM.value,
    },
    {
        "public_id": "SG-0013",
        "title": "Tamor river flash rise submerging riverside farmlands",
        "raw_text": "High volume snowmelt and rain flooded vegetable farmlands along Mulghat. Livestock stranded on river islet.",
        "crisis_type": "flood",
        "people_affected": 22,
        "immediate_needs": ["rescue"],
        "vulnerable_groups": [],
        "latitude": 26.9320,
        "longitude": 87.3340,
        "location_text": "Mulghat Riverbank, Dhankuta",
        "district": "Dhankuta",
        "contact_phone": "+977-9842099887",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 65.0,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0014",
        "title": "Hillside road collapse near Charikot hospital bypass",
        "raw_text": "Continuous rainfall washed away 40 meters of blacktopped road, preventing ambulance transport to regional hospital.",
        "crisis_type": "landslide",
        "people_affected": 40,
        "immediate_needs": ["medical", "equipment"],
        "vulnerable_groups": ["injured"],
        "latitude": 27.6710,
        "longitude": 86.0460,
        "location_text": "Charikot Hospital Road, Dolakha",
        "district": "Dolakha",
        "contact_phone": "+977-9844011223",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 75.0,
        "priority_label": PriorityLabelEnum.CRITICAL.value,
    },
    {
        "public_id": "SG-0015",
        "title": "Tea garden labor settlement swept by mountain torrent",
        "raw_text": "Heavy cloudburst in Kanyam triggered rapid torrent that inundated 12 tea estate workers' quarters.",
        "crisis_type": "flood",
        "people_affected": 48,
        "immediate_needs": ["shelter", "food", "water"],
        "vulnerable_groups": ["children", "elderly"],
        "latitude": 26.8610,
        "longitude": 88.0620,
        "location_text": "Kanyam Tea Estate Ward 4, Ilam",
        "district": "Ilam",
        "contact_phone": "+977-9852611223",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 74.5,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0016",
        "title": "Kamala river dike seepage threatening Inaruwa farmlands",
        "raw_text": "Seepage detected across 15 meters of earthen embankment. Community volunteers placing sandbags to prevent breach.",
        "crisis_type": "flood",
        "people_affected": 90,
        "immediate_needs": ["equipment", "rescue"],
        "vulnerable_groups": [],
        "latitude": 26.6020,
        "longitude": 87.1480,
        "location_text": "Inaruwa Ward 8, Sunsari",
        "district": "Sunsari",
        "contact_phone": "+977-9801566778",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 69.0,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0017",
        "title": "Rapti river overflow in Banke riverside settlement",
        "raw_text": "Seasonal monsoon flood inundated 30 huts in Holiya village. Families moved to community flood shelter.",
        "crisis_type": "flood",
        "people_affected": 110,
        "immediate_needs": ["water", "food", "shelter"],
        "vulnerable_groups": ["children", "elderly"],
        "latitude": 28.0240,
        "longitude": 81.6730,
        "location_text": "Holiya, Duduwa Rural Municipality, Banke",
        "district": "Banke",
        "contact_phone": "+977-9858022334",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 77.0,
        "priority_label": PriorityLabelEnum.CRITICAL.value,
    },
    {
        "public_id": "SG-0018",
        "title": "Trisuli highway rockfall blocking Malekhu freight route",
        "raw_text": "Boulders fell onto Prithvi Highway near Malekhu. One passenger bus sustained roof damage, 4 passengers with minor cuts.",
        "crisis_type": "landslide",
        "people_affected": 28,
        "immediate_needs": ["medical", "equipment"],
        "vulnerable_groups": ["injured"],
        "latitude": 27.8140,
        "longitude": 84.8210,
        "location_text": "Prithvi Highway, Malekhu, Dhading",
        "district": "Dhading",
        "contact_phone": "+977-9841778899",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 70.0,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0019",
        "title": "Birendranagar hillside slippage near Surkhet valley rim",
        "raw_text": "Soil liquefaction near water reservoir tank. 7 households at risk of downward slide.",
        "crisis_type": "landslide",
        "people_affected": 32,
        "immediate_needs": ["shelter", "rescue"],
        "vulnerable_groups": ["elderly"],
        "latitude": 28.6010,
        "longitude": 81.6320,
        "location_text": "Birendranagar Ward 4, Surkhet",
        "district": "Surkhet",
        "contact_phone": "+977-9858044556",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 66.0,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0020",
        "title": "Karnali river bank erosion cutting off Chisapani market track",
        "raw_text": "Strong Karnali currents eroded 50 meters of embankment trail leading to Chisapani bridge market.",
        "crisis_type": "flood",
        "people_affected": 60,
        "immediate_needs": ["equipment"],
        "vulnerable_groups": [],
        "latitude": 28.6420,
        "longitude": 81.2850,
        "location_text": "Chisapani, Bardiya",
        "district": "Bardiya",
        "contact_phone": "+977-9848033221",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 63.0,
        "priority_label": PriorityLabelEnum.MEDIUM.value,
    },
    {
        "public_id": "SG-0021",
        "title": "Dhangadhi urban drainage backflow during torrential rain",
        "raw_text": "Sukuti stream backflow entered residential homes in Ward 2. 18 homes with 1 meter standing water.",
        "crisis_type": "flood",
        "people_affected": 75,
        "immediate_needs": ["rescue", "water"],
        "vulnerable_groups": ["children"],
        "latitude": 28.6850,
        "longitude": 80.5930,
        "location_text": "Dhangadhi Ward 2, Kailali",
        "district": "Kailali",
        "contact_phone": "+977-9858422110",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 72.0,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0022",
        "title": "Hetauda industrial chemical warehouse electrical fire",
        "raw_text": "Electrical short circuit sparked fire in packaging storehouse. Fire brigade mobilized, smoke evacuation in progress.",
        "crisis_type": "fire",
        "people_affected": 20,
        "immediate_needs": ["medical"],
        "vulnerable_groups": [],
        "latitude": 27.4280,
        "longitude": 85.0320,
        "location_text": "Hetauda Industrial District, Makwanpur",
        "district": "Makwanpur",
        "contact_phone": "+977-9855033441",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 68.0,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0023",
        "title": "Tansen cliff road landslide blocking Palpa-Butwal link",
        "raw_text": "Siddhababa corridor active rockslide blocked Siddhartha Highway. 25 freight trucks lined up safely outside danger zone.",
        "crisis_type": "landslide",
        "people_affected": 30,
        "immediate_needs": ["equipment"],
        "vulnerable_groups": [],
        "latitude": 27.7650,
        "longitude": 83.5230,
        "location_text": "Siddhababa Section, Palpa",
        "district": "Palpa",
        "contact_phone": "+977-9857022119",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 65.0,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0024",
        "title": "Bhaktapur Hanumante river inundation near Sallaghari",
        "raw_text": "Hanumante river overflowed retaining walls, flooding pottery workshops and ground floor homes.",
        "crisis_type": "flood",
        "people_affected": 42,
        "immediate_needs": ["rescue", "water"],
        "vulnerable_groups": ["elderly"],
        "latitude": 27.6715,
        "longitude": 85.4120,
        "location_text": "Sallaghari Bridge Corridor, Bhaktapur",
        "district": "Bhaktapur",
        "contact_phone": "+977-9841990011",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 71.5,
        "priority_label": PriorityLabelEnum.HIGH.value,
    },
    {
        "public_id": "SG-0025",
        "title": "Sindhuli BP Highway subsidence near Khurkot bend",
        "raw_text": "Sunkoshi river scouring weakened road embankment. Single lane traffic opened with police flag marshals.",
        "crisis_type": "landslide",
        "people_affected": 12,
        "immediate_needs": ["equipment"],
        "vulnerable_groups": [],
        "latitude": 27.3320,
        "longitude": 85.9920,
        "location_text": "Khurkot Section, BP Highway, Sindhuli",
        "district": "Sindhuli",
        "contact_phone": "+977-9844088776",
        "status": IncidentStatusEnum.VERIFIED.value,
        "verification_state": VerificationStateEnum.VERIFIED.value,
        "priority_score": 58.0,
        "priority_label": PriorityLabelEnum.MEDIUM.value,
    }
]

DEMO_DEPARTMENTS = [
    {
        "name": "Koshi Disaster Response HQ",
        "district": "Sunsari",
        "description": "Primary regional disaster management and river flooding coordination center for Koshi Province."
    },
    {
        "name": "Eastern Nepal Emergency Medical Unit",
        "district": "Morang",
        "description": "Mobile medical response and emergency triage unit covering Biratnagar and surrounding districts."
    },
    {
        "name": "Himalayan Search and Rescue",
        "district": "Sindhupalchok",
        "description": "High-altitude and steep terrain landslide rescue team specialized in technical rope and swiftwater rescue."
    },
    {
        "name": "National Crisis Coordination Cell",
        "district": "Kathmandu",
        "description": "Inter-agency humanitarian coordination, resource staging, and strategic command."
    }
]

DEMO_USERS = [
    {
        "email": "admin@sahayog.test",
        "full_name": "Anamika Limbu (Admin)",
        "password": "Admin123!",
        "role": RoleEnum.ADMIN,
        "phone": "+977-9801122334",
        "preferred_language": "en",
        "approval_status": ApprovalStatusEnum.APPROVED,
        "department_name": "National Crisis Coordination Cell"
    },
    {
        "email": "coordinator@sahayog.test",
        "full_name": "Anamika Limbu (Lead Coordinator)",
        "password": "Coordinator123!",
        "role": RoleEnum.COORDINATOR,
        "phone": "+977-9812345678",
        "preferred_language": "en",
        "approval_status": ApprovalStatusEnum.APPROVED,
        "department_name": "Koshi Disaster Response HQ"
    },
    {
        "email": "volunteer@sahayog.test",
        "full_name": "Anamika Limbu (Volunteer Responder)",
        "password": "Volunteer123!",
        "role": RoleEnum.VOLUNTEER,
        "phone": "+977-9841234567",
        "preferred_language": "ne",
        "approval_status": ApprovalStatusEnum.APPROVED,
        "department_name": None
    },
    {
        "email": "volunteer2@sahayog.test",
        "full_name": "Anamika Limbu (Swiftwater Specialist)",
        "password": "Volunteer123!",
        "role": RoleEnum.VOLUNTEER,
        "phone": "+977-9841987654",
        "preferred_language": "ne",
        "approval_status": ApprovalStatusEnum.APPROVED,
        "department_name": None
    },
    {
        "email": "volunteer3@sahayog.test",
        "full_name": "Anamika Limbu (Medical Volunteer)",
        "password": "Volunteer123!",
        "role": RoleEnum.VOLUNTEER,
        "phone": "+977-9841556677",
        "preferred_language": "en",
        "approval_status": ApprovalStatusEnum.APPROVED,
        "department_name": None
    },
    {
        "email": "pending_volunteer@sahayog.test",
        "full_name": "Anamika Limbu (Volunteer Applicant)",
        "password": "Volunteer123!",
        "role": RoleEnum.VOLUNTEER,
        "phone": "+977-9847654321",
        "preferred_language": "ne",
        "approval_status": ApprovalStatusEnum.PENDING,
        "department_name": None
    },
    {
        "email": "citizen@sahayog.test",
        "full_name": "Anamika Limbu (Citizen Reporter)",
        "password": "Citizen123!",
        "role": RoleEnum.CITIZEN,
        "phone": "+977-9801234567",
        "preferred_language": "ne",
        "approval_status": ApprovalStatusEnum.APPROVED,
        "department_name": None
    }
]

# 15 Resources across multiple regions and categories
DEMO_RESOURCES = [
    {
        "name": "Inflatable Rescue Raft (6-Person)",
        "resource_type": ResourceTypeEnum.VEHICLE.value,
        "quantity": 8.0,
        "allocated_quantity": 2.0,
        "unit": "boats",
        "latitude": 26.8378,
        "longitude": 87.1592,
        "location_text": "Barahakshetra Emergency Depot, Sunsari",
        "contact_info": "+977-9801122334 (HQ Staging)",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 3.0,
        "provider_org": "Nepal Red Cross Society Sunsari",
    },
    {
        "name": "Water Purification Sachets (1,000 Liters each)",
        "resource_type": ResourceTypeEnum.WATER.value,
        "quantity": 1500.0,
        "allocated_quantity": 200.0,
        "unit": "sachets",
        "latitude": 26.8124,
        "longitude": 87.2834,
        "location_text": "Dharan Municipal Warehouse, Sunsari",
        "contact_info": "+977-9811223344",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 250.0,
        "provider_org": "WaterAid Nepal / Koshi Provincial Pool",
    },
    {
        "name": "Emergency Food Relief Rations (7-Day Pack)",
        "resource_type": ResourceTypeEnum.FOOD.value,
        "quantity": 400.0,
        "allocated_quantity": 50.0,
        "unit": "boxes",
        "latitude": 26.4525,
        "longitude": 87.2718,
        "location_text": "Biratnagar Central Staging Ground, Morang",
        "contact_info": "+977-9842233445",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 80.0,
        "provider_org": "World Food Programme / District Disaster Fund",
    },
    {
        "name": "Emergency Trauma First Aid Kit",
        "resource_type": ResourceTypeEnum.MEDICINE.value,
        "quantity": 25.0,
        "allocated_quantity": 5.0,
        "unit": "kits",
        "latitude": 26.4525,
        "longitude": 87.2718,
        "location_text": "Biratnagar Medical Logistics Hub, Morang",
        "contact_info": "+977-9841234567",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 8.0,
        "provider_org": "Eastern Nepal Emergency Medical Unit",
    },
    {
        "name": "All-Weather Family Tents (6 Person)",
        "resource_type": ResourceTypeEnum.SHELTER.value,
        "quantity": 12.0,
        "allocated_quantity": 10.0,
        "unit": "tents",
        "latitude": 26.8378,
        "longitude": 87.1592,
        "location_text": "Prakashpur Community Center, Sunsari",
        "contact_info": "+977-9812345678",
        "availability": ResourceAvailabilityEnum.LIMITED.value,
        "low_stock_threshold": 5.0,
        "provider_org": "Koshi Disaster Response HQ",
    },
    {
        "name": "High-Clearance 4x4 Ambulance",
        "resource_type": ResourceTypeEnum.VEHICLE.value,
        "quantity": 3.0,
        "allocated_quantity": 2.0,
        "unit": "vehicles",
        "latitude": 26.4525,
        "longitude": 87.2718,
        "location_text": "Koshi Zonal Hospital Campus, Biratnagar",
        "contact_info": "+977-9841122334",
        "availability": ResourceAvailabilityEnum.LIMITED.value,
        "low_stock_threshold": 2.0,
        "provider_org": "Ministry of Social Development, Koshi",
    },
    {
        "name": "Heavy Debris Removal Excavator (CAT 320)",
        "resource_type": ResourceTypeEnum.EQUIPMENT.value,
        "quantity": 2.0,
        "allocated_quantity": 1.0,
        "unit": "machines",
        "latitude": 27.9542,
        "longitude": 85.9421,
        "location_text": "Tatopani Highway Division Camp, Sindhupalchok",
        "contact_info": "+977-9851020304",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 1.0,
        "provider_org": "Department of Roads Nepal",
    },
    {
        "name": "Certified Swiftwater Rescue Personnel Squad",
        "resource_type": ResourceTypeEnum.PERSONNEL.value,
        "quantity": 15.0,
        "allocated_quantity": 6.0,
        "unit": "responders",
        "latitude": 26.8378,
        "longitude": 87.1592,
        "location_text": "Sunsari Armed Police Force Post, Chatara",
        "contact_info": "+977-9801239876",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 5.0,
        "provider_org": "Armed Police Force Disaster Management Battalion",
    },
    {
        "name": "Emergency Blanket Bales (100 pcs per bale)",
        "resource_type": ResourceTypeEnum.SHELTER.value,
        "quantity": 35.0,
        "allocated_quantity": 5.0,
        "unit": "bales",
        "latitude": 27.7172,
        "longitude": 85.3240,
        "location_text": "National Emergency Warehouse, Kathmandu",
        "contact_info": "+977-9851011223",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 10.0,
        "provider_org": "Nepal Red Cross Society HQ",
    },
    {
        "name": "Portable High-Volume De-Watering Water Pump",
        "resource_type": ResourceTypeEnum.EQUIPMENT.value,
        "quantity": 6.0,
        "allocated_quantity": 2.0,
        "unit": "units",
        "latitude": 26.4525,
        "longitude": 87.2718,
        "location_text": "Morang Irrigation Depot, Biratnagar",
        "contact_info": "+977-9842011998",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 2.0,
        "provider_org": "Department of Water Resources & Irrigation",
    },
    {
        "name": "Solar Battery Lighting Stems & Phone Chargers",
        "resource_type": ResourceTypeEnum.EQUIPMENT.value,
        "quantity": 50.0,
        "allocated_quantity": 8.0,
        "unit": "units",
        "latitude": 27.9542,
        "longitude": 85.9421,
        "location_text": "Sindhupalchok Emergency Stockpile, Chautara",
        "contact_info": "+977-9851122334",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 12.0,
        "provider_org": "Alternative Energy Promotion Centre (AEPC)",
    },
    {
        "name": "Emergency Medical ORS & Zinc Rehydration Packs",
        "resource_type": ResourceTypeEnum.MEDICINE.value,
        "quantity": 800.0,
        "allocated_quantity": 100.0,
        "unit": "boxes",
        "latitude": 26.8124,
        "longitude": 87.2834,
        "location_text": "BP Koirala Institute of Health Sciences, Dharan",
        "contact_info": "+977-9852033112",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 150.0,
        "provider_org": "BPKIHS Community Health Department",
    },
    {
        "name": "Technical Mountain Climbing & Rope Rescue Kit",
        "resource_type": ResourceTypeEnum.EQUIPMENT.value,
        "quantity": 10.0,
        "allocated_quantity": 3.0,
        "unit": "kits",
        "latitude": 27.9542,
        "longitude": 85.9421,
        "location_text": "Bhotekoshi Rescue Outpost, Sindhupalchok",
        "contact_info": "+977-9841890123",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 3.0,
        "provider_org": "Nepal Mountaineering Association Rescue Pool",
    },
    {
        "name": "Reinforced Sandbag Bundles (500 pcs/bundle)",
        "resource_type": ResourceTypeEnum.EQUIPMENT.value,
        "quantity": 60.0,
        "allocated_quantity": 25.0,
        "unit": "bundles",
        "latitude": 26.8378,
        "longitude": 87.1592,
        "location_text": "Chatara Embankment Protection Yard, Sunsari",
        "contact_info": "+977-9801239876",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 15.0,
        "provider_org": "Koshi River Basin Management Project",
    },
    {
        "name": "High-Nutrient Ready-to-Use Supplementary Food (RUSF)",
        "resource_type": ResourceTypeEnum.FOOD.value,
        "quantity": 250.0,
        "allocated_quantity": 30.0,
        "unit": "cartons",
        "latitude": 27.7172,
        "longitude": 85.3240,
        "location_text": "Humanitarian Supply Hub, Kathmandu",
        "contact_info": "+977-9851099887",
        "availability": ResourceAvailabilityEnum.AVAILABLE.value,
        "low_stock_threshold": 40.0,
        "provider_org": "UNICEF Nepal Logistics Depot",
    }
]

# 6 Alerts at mixed levels with genuine Nepali & English text
DEMO_ALERTS = [
    {
        "level": "critical",
        "title": "Urgent Flash Flood Warning in Lower Koshi Basin",
        "title_ne": "तल्लो कोशी तटीय क्षेत्रमा भीषण बाढीको उच्च जोखिम",
        "district": "Sunsari",
        "body": "River discharge exceeding danger mark at Chatara. Residents in low-lying riverbanks of Prakashpur and Barahakshetra must evacuate to high ground immediately.",
        "body_ne": "चतरामा नदीको सतह खतराको तह नाघेको छ। प्रकाशपुर र वराहक्षेत्रका तटीय बासिन्दाहरू तुरुन्त सुरक्षित अग्लो स्थानमा जानुहोस्।",
    },
    {
        "level": "warning",
        "title": "Araniko Highway Landslide Watch",
        "title_ne": "अरनिको राजमार्गमा पहिरोको जोखिम",
        "district": "Sindhupalchok",
        "body": "Continuous torrential rain triggered rockfalls between Bahrabise and Tatopani. Avoid non-essential night travel.",
        "body_ne": "निरन्तरको भारी वर्षाका कारण बाह्रबिसे र तातोपानी खण्डमा ढुङ्गा खसिरहेको छ। रातको समयमा अनावश्यक यात्रा नगर्नुहोस्।",
    },
    {
        "level": "warning",
        "title": "Biratnagar Urban Inundation Alert",
        "title_ne": "विराटनगर सहरी डुबान सतर्कता",
        "district": "Morang",
        "body": "Keshalia and Singhiya rivers overflowing into Wards 1, 3, and 12. Medical clinics and low floor residences advised to move valuables.",
        "body_ne": "केशलीया र सिङ्घिया खोलाको बाढी वडा १, ३ र १२ मा पसेको छ। स्वास्थ्य चौकी तथा भुइँतलामा रहेका बासिन्दा सतर्क रहनुहोस्।",
    },
    {
        "level": "info",
        "title": "Emergency Relief Staging Base Established in Dharan",
        "title_ne": "धरानमा आपतकालीन राहत भण्डार स्थापना",
        "district": "Sunsari",
        "body": "Clean drinking water sachets and dry food rations ready at Dharan Ward 16 community hall for displaced families.",
        "body_ne": "धरान १६ को सामुदायिक भवनमा विस्थापित परिवारहरूका लागि शुद्ध खानेपानी र सुक्खा खाद्यान्न वितरण केन्द्र खुला गरिएको छ।",
    },
    {
        "level": "info",
        "title": "Monsoon Preparedness Protocol Active in Kathmandu Valley",
        "title_ne": "काठमाडौं उपत्यकामा मनसुन पूर्वतयारी सक्रिय",
        "district": "Kathmandu",
        "body": "Municipal emergency response squads deployed along Bagmati and Bishnumati corridors on standby.",
        "body_ne": "बागमती र विष्णुमती तटीय क्षेत्रमा नगर प्रहरी तथा विपद् टोली तयारी अवस्थामा तैनाथ गरिएको छ।",
    },
    {
        "level": "critical",
        "title": "Arun River Tributary Blockage Alert",
        "title_ne": "अरुण नदी सहायक खोला थुनिएको चेतावनी",
        "district": "Sankhuwasabha",
        "body": "Minor debris blockage reported near Bhotkhola. Downstream communities in Khandbari advised to stay vigilant.",
        "body_ne": "भोटखोला नजिक पहिरोले खोला थुनिएको सूचना प्राप्त भएको छ। खाँदबारी र तटीय क्षेत्रका बासिन्दा सतर्क रहनुहोस्।",
    }
]

# 12 Safety tips (4 flood, 4 landslide, 4 earthquake) with authentic English and Nepali translations
DEMO_SAFETY_TIPS = [
    # Flood tips
    {
        "hazard": "flood",
        "text_en": "Move immediately to higher ground or reinforced concrete structures if water levels rise.",
        "text_ne": "पानीको सतह बढ्न थालेमा तुरुन्तै अग्लो ठाउँ वा पक्की घरको माथिल्लो तलामा जानुहोस्।",
        "category": "during",
        "order_num": 1,
    },
    {
        "hazard": "flood",
        "text_en": "Never attempt to walk, swim, or drive through flowing floodwaters.",
        "text_ne": "बगिरहेको बाढीको पानीमा हिँड्ने, पौडी खेल्ने वा गाडी चलाउने प्रयास कहिल्यै नगर्नुहोस्।",
        "category": "during",
        "order_num": 2,
    },
    {
        "hazard": "flood",
        "text_en": "Boil all drinking water or use water purification drops before consumption.",
        "text_ne": "पिउने पानी सधैं उमालेर वा शुद्धीकरण औषधि प्रयोग गरेर मात्र पिउनुहोस्।",
        "category": "after",
        "order_num": 3,
    },
    {
        "hazard": "flood",
        "text_en": "Keep emergency documents, dry rations, and vital medicines in a sealed waterproof plastic bag.",
        "text_ne": "महत्त्वपूर्ण कागजात, सुक्खा खानेकुरा र आवश्यक औषधिहरूलाई प्लास्टिकको झोलामा सुरक्षित राख्नुहोस्।",
        "category": "before",
        "order_num": 4,
    },
    # Landslide tips
    {
        "hazard": "landslide",
        "text_en": "Stay alert for unusual sounds like cracking trees or rolling boulders on hillsides.",
        "text_ne": "पहाडी भिरालो जमिनमा रुख भाँचिएको वा ढुङ्गा खसेको आवाज सुनेमा तुरुन्त सतर्क हुनुहोस्।",
        "category": "before",
        "order_num": 5,
    },
    {
        "hazard": "landslide",
        "text_en": "Avoid sleeping in ground-floor rooms adjacent to steep outdoor slopes during prolonged rainfall.",
        "text_ne": "लगातार पानी परिरहेको समयमा भिरालो पाखासँग जोडिएका भुइँतलाका कोठाहरूमा नसुत्नुहोस्।",
        "category": "during",
        "order_num": 6,
    },
    {
        "hazard": "landslide",
        "text_en": "If caught near an active debris flow, run perpendicular to the slide path, never downhill.",
        "text_ne": "पहिरो आउन थालेमा त्यसको सिधा बाटोबाट दायाँ वा बायाँतर्फ भाग्नुहोस्, तलतिर नदौडिनुहोस्।",
        "category": "during",
        "order_num": 7,
    },
    {
        "hazard": "landslide",
        "text_en": "Report new ground cracks or sudden stream muddiness to local coordinators immediately.",
        "text_ne": "जमिनमा नयाँ धाँजा फाटेको वा खोलामा धमिलो पानी बढेको देखेमा तुरुन्त खबर गर्नुहोस्।",
        "category": "after",
        "order_num": 8,
    },
    # Earthquake tips
    {
        "hazard": "earthquake",
        "text_en": "Drop, Cover, and Hold On beneath sturdy furniture during ground shaking.",
        "text_ne": "भुइँचालोको धक्का महसुस हुनासाथ भुइँमा निहुरिनुहोस्, बलियो टेबलमुनि टाउको छोप्नुहोस् र समात्नुहोस्।",
        "category": "during",
        "order_num": 9,
    },
    {
        "hazard": "earthquake",
        "text_en": "Stay away from glass windows, exterior walls, and overhead electric utility poles.",
        "text_ne": "झ्यालका सिसा, बाहिरी पर्खाल र बिजुलीका पोलहरूबाट टाढै रहनुहोस्।",
        "category": "during",
        "order_num": 10,
    },
    {
        "hazard": "earthquake",
        "text_en": "Do not use elevators during or immediately after an earthquake tremor.",
        "text_ne": "भूकम्प आउँदा वा त्यसपछि तुरुन्तै लिफ्टको प्रयोग कहिल्यै नगर्नुहोस्।",
        "category": "during",
        "order_num": 11,
    },
    {
        "hazard": "earthquake",
        "text_en": "Turn off gas cylinders and main electrical switches before evacuating calmly.",
        "text_ne": "घरबाहिर निस्कनुअघि ग्यास सिलिन्डरको रेगुलेटर र बिजुलीको मेन स्विच बन्द गर्नुहोस्।",
        "category": "after",
        "order_num": 12,
    }
]

# 3 Verified official Nepal emergency hotlines
DEMO_EMERGENCY_CONTACTS = [
    {
        "name_en": "Nepal Police Emergency Dispatch",
        "name_ne": "नेपाल प्रहरी आपतकालीन सेवा",
        "number": "100",
        "description_en": "National emergency police hotline for search, security, and rescue dispatch",
        "description_ne": "सुरक्षा, खोज तथा उद्धारका लागि राष्ट्रिय प्रहरी सेवा",
        "is_toll_free": True,
        "order_num": 1
    },
    {
        "name_en": "Fire Brigade & Rescue Service",
        "name_ne": "दमकल तथा विपद् नियन्त्रण",
        "number": "101",
        "description_en": "Immediate response for fires, chemical hazards, and structural entrapment",
        "description_ne": "आगलागी, रासायनिक जोखिम तथा विपद् नियन्त्रण",
        "is_toll_free": True,
        "order_num": 2
    },
    {
        "name_en": "Ambulance & Emergency Medical Hotline",
        "name_ne": "एम्बुलेन्स तथा प्राथमिक स्वास्थ्य सेवा",
        "number": "102",
        "description_en": "Emergency medical dispatch, patient transport, and triage guidance",
        "description_ne": "तत्काल एम्बुलेन्स सेवा, बिरामी ढुवानी र प्राथमिक उपचार समन्वय",
        "is_toll_free": True,
        "order_num": 3
    }
]

# Relief Fund Demo Campaigns
DEMO_CAMPAIGNS = [
    {
        "slug": "general-relief-fund",
        "title_en": "National Disaster Relief & Rehabilitation Fund",
        "title_ne": "राष्ट्रिय विपद् राहत तथा पुनर्स्थापना कोष",
        "description_en": "Sahayog AI verified national emergency reserve providing rapid relief kits, clean water, medical aid, and shelter to communities impacted by natural disasters across Nepal.",
        "description_ne": "नेपालभर प्राकृतिक प्रकोपबाट प्रभावित समुदायहरूलाई तत्काल राहत सामग्री, स्वच्छ खानेपानी, स्वास्थ्य सेवा र अस्थायी आवास उपलब्ध गराउन स्थापित राष्ट्रिय कोष।",
        "goal_paisa": 1000000000,  # NPR 10,000,000 (1 Crore)
        "status": CampaignStatusEnum.ACTIVE.value,
        "is_default": True,
        "incident_pub_id": None,
        "district": None,
    },
    {
        "slug": "koshi-flood-emergency",
        "title_en": "Koshi River Flood Emergency Response Fund",
        "title_ne": "कोशी नदी बाढी आपतकालीन उद्धार तथा राहत कोष",
        "description_en": "Targeted emergency fund for Sunsari & Morang riverbank settlements affected by the Koshi embankment breaches. Funds swiftwater rescue boats, purification tablets, and high-protein ration packs.",
        "description_ne": "कोशी बाँध कटानबाट प्रभावित सुनसरी र मोरङका तटीय बस्तीहरूको आपतकालीन डुङ्गा उद्धार, पानी शुद्धीकरण चक्की र पोषणयुक्त खाद्य सामग्रीका लागि लक्षित कोष।",
        "goal_paisa": 350000000,  # NPR 3,500,000 (35 Lakhs)
        "status": CampaignStatusEnum.ACTIVE.value,
        "is_default": False,
        "incident_pub_id": "SG-0001",
        "district": "Sunsari",
    },
    {
        "slug": "helambu-landslide-aid",
        "title_en": "Sindhupalchok Helambu Hillside Landslide Relief",
        "title_ne": "सिन्धुपाल्चोक हेलम्बु पहिरो राहत तथा सडक सुचारु कोष",
        "description_en": "Dedicated aid for Helambu and Bhotekoshi families cut off by severe monsoon landslides. Directly covers heavy debris clearance fuel, temporary tarpaulins, and mountain medical triage.",
        "description_ne": "वर्षायामको भीषण पहिरोबाट यातायात विच्छेद भएका हेलम्बु र भोटेकोशी क्षेत्रका परिवारलाई भारी उपकरण, इन्धन, त्रिपाल र प्राथमिक स्वास्थ्य सेवाका लागि समर्पित कोष।",
        "goal_paisa": 200000000,  # NPR 2,000,000 (20 Lakhs)
        "status": CampaignStatusEnum.ACTIVE.value,
        "is_default": False,
        "incident_pub_id": "SG-0003",
        "district": "Sindhupalchok",
    },
]

# 30 Realistic, simulated donations across campaigns
DEMO_DONATIONS = [
    {"ref": "DN-2026-000001", "campaign_slug": "general-relief-fund", "name": "Suman Adhikari", "anon": False, "amount": 1000000, "provider": "esewa", "msg": "For immediate rescue assistance in Sunsari.", "days_ago": 6},
    {"ref": "DN-2026-000002", "campaign_slug": "koshi-flood-emergency", "name": "Prerana Thapa", "anon": False, "amount": 500000, "provider": "khalti", "msg": "Stay strong Koshi community!", "days_ago": 6},
    {"ref": "DN-2026-000003", "campaign_slug": "general-relief-fund", "name": "Anonymous", "anon": True, "amount": 2500000, "provider": "esewa", "msg": "Praying for quick recovery.", "days_ago": 5},
    {"ref": "DN-2026-000004", "campaign_slug": "koshi-flood-emergency", "name": "Bikash Shrestha", "anon": False, "amount": 1500000, "provider": "khalti", "msg": "Small contribution from Dharan.", "days_ago": 5},
    {"ref": "DN-2026-000005", "campaign_slug": "general-relief-fund", "name": "Aarati Gurung", "anon": False, "amount": 5000000, "provider": "mock", "msg": "Youth for Humanitarian Response support.", "days_ago": 5},
    {"ref": "DN-2026-000006", "campaign_slug": "koshi-flood-emergency", "name": "Kathmandu IT Community", "anon": False, "amount": 10000000, "provider": "esewa", "msg": "Tech professionals standing with disaster victims.", "days_ago": 4},
    {"ref": "DN-2026-000007", "campaign_slug": "helambu-landslide-aid", "name": "Dr. Ramesh Poudel", "anon": False, "amount": 2000000, "provider": "khalti", "msg": "For essential medical and triage supplies.", "days_ago": 4},
    {"ref": "DN-2026-000008", "campaign_slug": "general-relief-fund", "name": "Anonymous", "anon": True, "amount": 1000000, "provider": "mock", "msg": "हर नेपालीको साथ छ।", "days_ago": 4},
    {"ref": "DN-2026-000009", "campaign_slug": "koshi-flood-emergency", "name": "Sunita Karki", "anon": False, "amount": 300000, "provider": "esewa", "msg": "From Itahari with love.", "days_ago": 4},
    {"ref": "DN-2026-000010", "campaign_slug": "helambu-landslide-aid", "name": "Pokhara Trekkers Club", "anon": False, "amount": 4000000, "provider": "khalti", "msg": "Towards landslide path clearance.", "days_ago": 3},
    {"ref": "DN-2026-000011", "campaign_slug": "helambu-landslide-aid", "name": "Deepak & Rita Tamang", "anon": False, "amount": 1500000, "provider": "esewa", "msg": "हेलम्बुका दिदीबहिनीलाई सानो मद्दत।", "days_ago": 3},
    {"ref": "DN-2026-000012", "campaign_slug": "general-relief-fund", "name": "Nepal Diaspora Alliance UK", "anon": False, "amount": 15000000, "provider": "mock", "msg": "Non-resident Nepali solidarity fund.", "days_ago": 3},
    {"ref": "DN-2026-000013", "campaign_slug": "koshi-flood-emergency", "name": "Anonymous", "anon": True, "amount": 500000, "provider": "khalti", "msg": None, "days_ago": 3},
    {"ref": "DN-2026-000014", "campaign_slug": "koshi-flood-emergency", "name": "Kiran Basnet", "anon": False, "amount": 2000000, "provider": "esewa", "msg": "For baby food and clean water.", "days_ago": 3},
    {"ref": "DN-2026-000015", "campaign_slug": "general-relief-fund", "name": "Biratnagar Rotary Youth", "anon": False, "amount": 5000000, "provider": "esewa", "msg": "Community service in action.", "days_ago": 2},
    {"ref": "DN-2026-000016", "campaign_slug": "koshi-flood-emergency", "name": "Pooja Regmi", "anon": False, "amount": 800000, "provider": "khalti", "msg": "Safe drinking water for affected families.", "days_ago": 2},
    {"ref": "DN-2026-000017", "campaign_slug": "general-relief-fund", "name": "Anonymous", "anon": True, "amount": 3000000, "provider": "mock", "msg": "जय नेपाल, सबै सुरक्षित रहनुहोस्।", "days_ago": 2},
    {"ref": "DN-2026-000018", "campaign_slug": "koshi-flood-emergency", "name": "Manoj Chaudhary", "anon": False, "amount": 1200000, "provider": "esewa", "msg": "With respect from Birgunj.", "days_ago": 2},
    {"ref": "DN-2026-000019", "campaign_slug": "general-relief-fund", "name": "Srijana Mahat", "anon": False, "amount": 600000, "provider": "khalti", "msg": "Support for primary health posts.", "days_ago": 2},
    {"ref": "DN-2026-000020", "campaign_slug": "koshi-flood-emergency", "name": "Anonymous", "anon": True, "amount": 1000000, "provider": "esewa", "msg": None, "days_ago": 1},
    {"ref": "DN-2026-000021", "campaign_slug": "helambu-landslide-aid", "name": "Gaurav Joshi", "anon": False, "amount": 2500000, "provider": "mock", "msg": "Emergency logistics support.", "days_ago": 1},
    {"ref": "DN-2026-000022", "campaign_slug": "helambu-landslide-aid", "name": "Dawa Sherpa", "anon": False, "amount": 3500000, "provider": "esewa", "msg": "High-altitude rescue aid.", "days_ago": 1},
    {"ref": "DN-2026-000023", "campaign_slug": "general-relief-fund", "name": "Anonymous", "anon": True, "amount": 4000000, "provider": "khalti", "msg": "भगवानले सबैको रक्षा गरून्।", "days_ago": 1},
    {"ref": "DN-2026-000024", "campaign_slug": "general-relief-fund", "name": "Anil & Sabina Shakya", "anon": False, "amount": 1800000, "provider": "esewa", "msg": "Warm blankets for displaced elders.", "days_ago": 1},
    {"ref": "DN-2026-000025", "campaign_slug": "general-relief-fund", "name": "Himalayan Techies Group", "anon": False, "amount": 8000000, "provider": "mock", "msg": "Open source community contribution.", "days_ago": 1},
    {"ref": "DN-2026-000026", "campaign_slug": "koshi-flood-emergency", "name": "Kabita Bhattarai", "anon": False, "amount": 750000, "provider": "khalti", "msg": "Small token for children in need.", "days_ago": 0},
    {"ref": "DN-2026-000027", "campaign_slug": "general-relief-fund", "name": "Anonymous", "anon": True, "amount": 2000000, "provider": "esewa", "msg": None, "days_ago": 0},
    {"ref": "DN-2026-000028", "campaign_slug": "helambu-landslide-aid", "name": "Sanjiv Gautam", "anon": False, "amount": 1000000, "provider": "khalti", "msg": "Speedy recovery to Nepal's highways.", "days_ago": 0},
    {"ref": "DN-2026-000029", "campaign_slug": "koshi-flood-emergency", "name": "Samikshya Dahal", "anon": False, "amount": 900000, "provider": "esewa", "msg": "Hope this helps the flood victims.", "days_ago": 0},
    {"ref": "DN-2026-000030", "campaign_slug": "general-relief-fund", "name": "Anonymous", "anon": True, "amount": 5000000, "provider": "mock", "msg": "Together we overcome every crisis.", "days_ago": 0},
]

# 3 Realistic Sample Disbursements
DEMO_DISBURSEMENTS = [
    {
        "campaign_slug": "koshi-flood-emergency",
        "amount_paisa": 25000000,  # NPR 250,000
        "category": DisbursementCategoryEnum.WATER.value,
        "purpose": "Procurement of 500 drinking water purification kits and 200 life jackets for Prakashpur boat rescue team",
        "recipient_description": "Barahakshetra Emergency Disaster Relief Depot",
        "status": DisbursementStatusEnum.PAID.value,
        "receipt_file_path": "/receipts/disb-2026-koshi-water.pdf",
        "incident_pub_id": "SG-0001",
        "days_ago": 3,
    },
    {
        "campaign_slug": "helambu-landslide-aid",
        "amount_paisa": 18000000,  # NPR 180,000
        "category": DisbursementCategoryEnum.EQUIPMENT.value,
        "purpose": "Mobilization of CAT 320 excavator and diesel fuel for clearing Bhotekoshi highway blockage",
        "recipient_description": "Sindhupalchok Road Clearance Taskforce",
        "status": DisbursementStatusEnum.PAID.value,
        "receipt_file_path": "/receipts/disb-2026-helambu-excavator.pdf",
        "incident_pub_id": "SG-0003",
        "days_ago": 2,
    },
    {
        "campaign_slug": "general-relief-fund",
        "amount_paisa": 30000000,  # NPR 300,000
        "category": DisbursementCategoryEnum.MEDICINE.value,
        "purpose": "Emergency medical supplies, insulin cold-chain batteries, and first-aid kits for Biratnagar sub-health post",
        "recipient_description": "Morang Red Cross Emergency Triage Post",
        "status": DisbursementStatusEnum.PAID.value,
        "receipt_file_path": "/receipts/disb-2026-biratnagar-meds.pdf",
        "incident_pub_id": "SG-0004",
        "days_ago": 1,
    },
]


async def seed_database():
    """Seed departments, users, incidents, resources, volunteer profiles, public alerts, safety tips, contacts, and fund."""
    # Ensure tables exist and database triggers are configured
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await setup_fund_ledger_triggers(conn)

    async with AsyncSessionLocal() as session:
        # 0. Seed System Settings & Resource Types
        from app.models.settings import SystemSetting
        from app.models.resource import ResourceType

        st_stmt = select(SystemSetting).limit(1)
        st_res = await session.execute(st_stmt)
        if not st_res.scalar_one_or_none():
            session.add(SystemSetting(
                ai_confidence_threshold=0.70,
                duplicate_radius_meters=1000.0,
                duplicate_window_hours=24,
                auto_approve_volunteers=False,
                rate_limit_max_per_min=60,
                audit_log_retention_days=365,
                demo_mode=True,
            ))
            await session.flush()

        default_types = [
            ("water", "Clean drinking water, purification tablets, and water tankers"),
            ("food", "Emergency food rations, dry foods, and community kitchen supplies"),
            ("medicine", "Medical kits, trauma bandages, prescription medicines, and first aid"),
            ("shelter", "Emergency tarpaulins, family tents, and temporary shelter kits"),
            ("vehicle", "Rescue boats, 4x4 transport vehicles, motorcycles, and ambulances"),
            ("equipment", "Ropes, generators, dewatering pumps, chainsaws, and searchlights"),
            ("personnel", "Swiftwater rescue teams, emergency doctors, and technical climbers"),
        ]
        for rt_name, rt_desc in default_types:
            rt_stmt = select(ResourceType).where(ResourceType.name == rt_name)
            rt_res = await session.execute(rt_stmt)
            if not rt_res.scalar_one_or_none():
                session.add(ResourceType(name=rt_name, description=rt_desc, is_active=True))
        await session.flush()

        # 1. Seed Departments
        dept_map = {}
        for dept_data in DEMO_DEPARTMENTS:
            stmt = select(Department).where(Department.name == dept_data["name"])
            res = await session.execute(stmt)
            existing_dept = res.scalar_one_or_none()

            if not existing_dept:
                dept = Department(
                    name=dept_data["name"],
                    district=dept_data["district"],
                    description=dept_data["description"]
                )
                session.add(dept)
                await session.flush()
                dept_map[dept.name] = dept.id
                print(f"Created department: {dept.name}", flush=True)
            else:
                dept_map[existing_dept.name] = existing_dept.id

        # 2. Seed Users
        user_map = {}
        for user_data in DEMO_USERS:
            stmt = select(User).where(User.email == user_data["email"].lower())
            res = await session.execute(stmt)
            existing_user = res.scalar_one_or_none()

            if not existing_user:
                dept_id = dept_map.get(user_data["department_name"]) if user_data.get("department_name") else None
                user = User(
                    email=user_data["email"].lower(),
                    full_name=user_data["full_name"],
                    password_hash=get_password_hash(user_data["password"]),
                    role=user_data["role"],
                    phone=user_data["phone"],
                    preferred_language=user_data["preferred_language"],
                    is_active=True,
                    approval_status=user_data["approval_status"],
                    department_id=dept_id
                )
                session.add(user)
                await session.flush()
                user_map[user.email] = user
                print(f"Created user: {user.email} [{user.role.value}]", flush=True)
            else:
                existing_user.full_name = user_data["full_name"]
                user_map[existing_user.email] = existing_user

        # 3. Seed Volunteer Profiles
        volunteer_configs = [
            ("volunteer@sahayog.test", ["First Aid", "Swiftwater Rescue", "Community Navigation"], "Motorcycle", 26.8378, 87.1592, True, "Available for Sunsari & Morang emergency deployment."),
            ("volunteer2@sahayog.test", ["Search & Rescue", "Technical Rope Rescue", "Heavy Vehicle Driving"], "4x4 Truck", 27.9542, 85.9421, True, "Experienced in steep terrain landslides in Sindhupalchok."),
            ("volunteer3@sahayog.test", ["Emergency Nursing", "Triage", "Vaccination / Cold Chain"], "Scooter", 26.4525, 87.2718, True, "Stationed near Biratnagar zonal hospital, ready for clinic support."),
        ]
        for email, skills, vehicle, lat, lon, avail, notes in volunteer_configs:
            vol_user = user_map.get(email)
            if vol_user:
                stmt = select(VolunteerProfile).where(VolunteerProfile.user_id == vol_user.id)
                res = await session.execute(stmt)
                prof = res.scalar_one_or_none()
                if not prof:
                    prof = VolunteerProfile(
                        user_id=vol_user.id,
                        skills=skills,
                        vehicle_type=vehicle,
                        latitude=lat,
                        longitude=lon,
                        is_available=avail,
                        capacity_notes=notes,
                    )
                    session.add(prof)

        # 4. Seed Resources
        resource_map = {}
        for r_data in DEMO_RESOURCES:
            stmt = select(Resource).where(Resource.name == r_data["name"])
            res = await session.execute(stmt)
            existing_r = res.scalar_one_or_none()

            if not existing_r:
                r = Resource(
                    name=r_data["name"],
                    resource_type=r_data["resource_type"],
                    quantity=r_data["quantity"],
                    allocated_quantity=r_data["allocated_quantity"],
                    unit=r_data["unit"],
                    latitude=r_data["latitude"],
                    longitude=r_data["longitude"],
                    location_text=r_data["location_text"],
                    contact_info=r_data["contact_info"],
                    availability=r_data["availability"],
                    low_stock_threshold=r_data["low_stock_threshold"],
                    provider_org=r_data["provider_org"],
                    is_active=True,
                )
                session.add(r)
                await session.flush()
                resource_map[r.name] = r
                print(f"Created resource: {r.name} ({r.quantity} {r.unit})", flush=True)
            else:
                resource_map[existing_r.name] = existing_r

        # 5. Seed Incidents
        citizen_user = user_map.get("citizen@sahayog.test")
        citizen_id = citizen_user.id if citizen_user else None
        incident_map = {}

        for inc_data in DEMO_INCIDENTS:
            stmt = select(Incident).where(Incident.public_id == inc_data["public_id"])
            res = await session.execute(stmt)
            existing_inc = res.scalar_one_or_none()

            if not existing_inc:
                score, label, factors = compute_preliminary_score(
                    crisis_type=inc_data["crisis_type"],
                    people_affected=inc_data["people_affected"],
                    immediate_needs=inc_data["immediate_needs"],
                    vulnerable_groups=inc_data["vulnerable_groups"]
                )
                inc = Incident(
                    public_id=inc_data["public_id"],
                    reporter_id=citizen_id,
                    source="seed",
                    raw_text=inc_data["raw_text"],
                    original_language="ne",
                    normalized_text=inc_data["raw_text"],
                    title=inc_data["title"],
                    crisis_type=inc_data["crisis_type"],
                    people_affected=inc_data["people_affected"],
                    immediate_needs=inc_data["immediate_needs"],
                    vulnerable_groups=inc_data["vulnerable_groups"],
                    latitude=inc_data["latitude"],
                    longitude=inc_data["longitude"],
                    location_text=inc_data["location_text"],
                    district=inc_data["district"],
                    contact_phone=inc_data["contact_phone"],
                    status=inc_data["status"],
                    verification_state=inc_data["verification_state"],
                    priority_score=score,
                    priority_label=label,
                    priority_factors=factors,
                    ai_confidence=0.88,
                    ai_status=AIStatusEnum.DONE.value,
                    is_draft=False
                )
                session.add(inc)
                await session.flush()
                incident_map[inc.public_id] = inc
                print(f"Created incident: {inc.public_id} - {inc.title[:35]}...", flush=True)
            else:
                incident_map[existing_inc.public_id] = existing_inc

        # 6. Seed Tasks
        coordinator_user = user_map.get("coordinator@sahayog.test")
        vol1 = user_map.get("volunteer@sahayog.test")
        vol2 = user_map.get("volunteer2@sahayog.test")
        vol3 = user_map.get("volunteer3@sahayog.test")

        raft_res = resource_map.get("Inflatable Rescue Raft (6-Person)")
        water_res = resource_map.get("Water Purification Sachets (1,000 Liters each)")
        excavator_res = resource_map.get("Heavy Debris Removal Excavator (CAT 320)")

        demo_tasks = [
            {
                "incident_pub_id": "SG-0001",
                "assigned_to": vol1.id if vol1 else None,
                "assigned_by": coordinator_user.id if coordinator_user else None,
                "resource_id": raft_res.id if raft_res else None,
                "allocated_quantity": 1.0,
                "title": "Evacuate 14 villagers stranded on Prakashpur primary school roof",
                "description": "Coordinate with Nepal Police boat team. Deploy inflatable raft to rescue 4 children and 10 adults safely to high ground.",
                "priority": "critical",
                "status": TaskStatusEnum.ASSIGNED.value,
                "due_at": datetime.now(timezone.utc) + timedelta(hours=3),
            },
            {
                "incident_pub_id": "SG-0004",
                "assigned_to": vol3.id if vol3 else None,
                "assigned_by": coordinator_user.id if coordinator_user else None,
                "resource_id": None,
                "allocated_quantity": None,
                "title": "Insulin Cold Storage Preservation & Ward 12 Clinic Triage",
                "description": "Deliver mobile battery pack and cold ice-boxes to protect insulin vials. Triage 25 elderly patients for safe transfer.",
                "priority": "high",
                "status": TaskStatusEnum.ACCEPTED.value,
                "due_at": datetime.now(timezone.utc) + timedelta(hours=5),
            },
            {
                "incident_pub_id": "SG-0003",
                "assigned_to": vol2.id if vol2 else None,
                "assigned_by": coordinator_user.id if coordinator_user else None,
                "resource_id": excavator_res.id if excavator_res else None,
                "allocated_quantity": 1.0,
                "title": "Bhotekoshi Highway Debris Clearance & Stranded Transport Assistance",
                "description": "Clear primary road lane using CAT 320 excavator. Provide emergency biscuits and water to stranded transport passengers.",
                "priority": "high",
                "status": TaskStatusEnum.IN_PROGRESS.value,
                "due_at": datetime.now(timezone.utc) + timedelta(hours=8),
                "progress_notes": "[14:20] Excavator mobilized to site. Highway clearance in progress; single lane estimated open in 2 hours.",
            },
            {
                "incident_pub_id": "SG-0005",
                "assigned_to": vol1.id if vol1 else None,
                "assigned_by": coordinator_user.id if coordinator_user else None,
                "resource_id": water_res.id if water_res else None,
                "allocated_quantity": 200.0,
                "title": "Distribute Water Purification Sachets in Dharan Ward 16",
                "description": "Deliver 200 water purification packets to Ward 16 community center and demonstrate proper usage for safe drinking water.",
                "priority": "medium",
                "status": TaskStatusEnum.COMPLETED.value,
                "due_at": datetime.now(timezone.utc) - timedelta(hours=2),
                "completed_at": datetime.now(timezone.utc) - timedelta(hours=1),
                "progress_notes": "[Completed] Successfully distributed 200 sachets to 40 families. Clean water demonstration concluded.",
            }
        ]

        for t_data in demo_tasks:
            inc = incident_map.get(t_data["incident_pub_id"])
            if inc and t_data["assigned_to"]:
                stmt = select(Task).where(Task.title == t_data["title"])
                res = await session.execute(stmt)
                existing_t = res.scalar_one_or_none()
                if not existing_t:
                    t = Task(
                        incident_id=inc.id,
                        assigned_to=t_data["assigned_to"],
                        assigned_by=t_data["assigned_by"],
                        resource_id=t_data["resource_id"],
                        allocated_quantity=t_data["allocated_quantity"],
                        title=t_data["title"],
                        description=t_data["description"],
                        priority=t_data["priority"],
                        status=t_data["status"],
                        due_at=t_data.get("due_at"),
                        completed_at=t_data.get("completed_at"),
                        progress_notes=t_data.get("progress_notes"),
                    )
                    session.add(t)

        # 7. Seed Public Alerts (6 alerts)
        for a_data in DEMO_ALERTS:
            stmt = select(Alert).where(Alert.title == a_data["title"])
            res = await session.execute(stmt)
            if not res.scalar_one_or_none():
                alt = Alert(
                    level=a_data["level"],
                    title=a_data["title"],
                    title_ne=a_data.get("title_ne"),
                    body=a_data["body"],
                    body_ne=a_data.get("body_ne"),
                    district=a_data.get("district"),
                    expires_at=datetime.now(timezone.utc) + timedelta(days=2),
                    status="published",
                    source="manual",
                )
                session.add(alt)
                print(f"Created public alert: {alt.title[:35]}...", flush=True)

        # 8. Seed Public Safety Tips (12 tips)
        for s_data in DEMO_SAFETY_TIPS:
            stmt = select(SafetyTip).where(SafetyTip.text_en == s_data["text_en"])
            res = await session.execute(stmt)
            if not res.scalar_one_or_none():
                tip = SafetyTip(
                    hazard=s_data["hazard"],
                    text_en=s_data["text_en"],
                    text_ne=s_data["text_ne"],
                    category=s_data.get("category", "general"),
                    order_num=s_data.get("order_num", 0),
                )
                session.add(tip)
                print(f"Created safety tip [{tip.hazard}]: {tip.text_en[:35]}...", flush=True)

        # 9. Seed Public Emergency Contacts (3 hotlines)
        for c_data in DEMO_EMERGENCY_CONTACTS:
            stmt = select(EmergencyContact).where(EmergencyContact.number == c_data["number"])
            res = await session.execute(stmt)
            if not res.scalar_one_or_none():
                contact = EmergencyContact(
                    name_en=c_data["name_en"],
                    name_ne=c_data["name_ne"],
                    number=c_data["number"],
                    description_en=c_data.get("description_en"),
                    description_ne=c_data.get("description_ne"),
                    is_toll_free=c_data.get("is_toll_free", True),
                    order_num=c_data.get("order_num", 0),
                )
                session.add(contact)
                print(f"Created emergency contact: {contact.name_en} ({contact.number})", flush=True)

        # 10. Seed Relief Fund Campaigns, Donations, Disbursements, and Fund Ledger
        campaign_map = {}
        admin_u = user_map.get("admin@sahayog.test")
        coord_u = user_map.get("coordinator@sahayog.test")

        for c_data in DEMO_CAMPAIGNS:
            stmt = select(ReliefCampaign).where(ReliefCampaign.slug == c_data["slug"])
            res = await session.execute(stmt)
            existing_c = res.scalar_one_or_none()
            if not existing_c:
                inc = incident_map.get(c_data["incident_pub_id"]) if c_data.get("incident_pub_id") else None
                camp = ReliefCampaign(
                    slug=c_data["slug"],
                    title_en=c_data["title_en"],
                    title_ne=c_data["title_ne"],
                    description_en=c_data["description_en"],
                    description_ne=c_data["description_ne"],
                    goal_paisa=c_data["goal_paisa"],
                    status=c_data["status"],
                    is_default=c_data["is_default"],
                    district=c_data.get("district"),
                    incident_id=inc.id if inc else None,
                    created_by=admin_u.id if admin_u else None,
                )
                session.add(camp)
                await session.flush()
                campaign_map[camp.slug] = camp
                print(f"Created relief campaign: {camp.title_en} [{camp.slug}]", flush=True)
            else:
                campaign_map[existing_c.slug] = existing_c

        # Seed 30 simulated donations & ledger credits
        for d_data in DEMO_DONATIONS:
            stmt = select(Donation).where(Donation.reference == d_data["ref"])
            res = await session.execute(stmt)
            existing_d = res.scalar_one_or_none()
            if not existing_d:
                camp = campaign_map.get(d_data["campaign_slug"])
                if camp:
                    comp_time = datetime.now(timezone.utc) - timedelta(days=d_data["days_ago"], hours=2)
                    don = Donation(
                        reference=d_data["ref"],
                        campaign_id=camp.id,
                        donor_name=d_data["name"] if not d_data["anon"] else "Anonymous",
                        is_anonymous=d_data["anon"],
                        donor_email=f"donor{d_data['ref'][-3:]}@example.com" if not d_data["anon"] else None,
                        donor_message=d_data.get("msg"),
                        amount_paisa=d_data["amount"],
                        currency="NPR",
                        provider=d_data["provider"],
                        provider_txn_id=f"TXN-{d_data['provider'].upper()}-{d_data['ref']}",
                        status=DonationStatusEnum.SUCCEEDED.value,
                        is_demo=True,
                        created_at=comp_time - timedelta(minutes=2),
                        completed_at=comp_time,
                    )
                    session.add(don)
                    await session.flush()

                    # Corresponding immutable ledger entry
                    ledger_entry = FundLedger(
                        campaign_id=camp.id,
                        entry_type=LedgerEntryTypeEnum.DONATION.value,
                        amount_paisa=d_data["amount"],
                        donation_id=don.id,
                        note=f"Demo donation received: {don.reference}",
                        created_at=comp_time,
                    )
                    session.add(ledger_entry)

        # Seed 3 sample disbursements & ledger debits
        for disb_data in DEMO_DISBURSEMENTS:
            stmt = select(Disbursement).where(Disbursement.purpose == disb_data["purpose"])
            res = await session.execute(stmt)
            existing_disb = res.scalar_one_or_none()
            if not existing_disb:
                camp = campaign_map.get(disb_data["campaign_slug"])
                inc = incident_map.get(disb_data["incident_pub_id"]) if disb_data.get("incident_pub_id") else None
                if camp:
                    comp_time = datetime.now(timezone.utc) - timedelta(days=disb_data["days_ago"])
                    disb = Disbursement(
                        campaign_id=camp.id,
                        amount_paisa=disb_data["amount_paisa"],
                        purpose=disb_data["purpose"],
                        category=disb_data["category"],
                        incident_id=inc.id if inc else None,
                        recipient_description=disb_data["recipient_description"],
                        receipt_file_path=disb_data.get("receipt_file_path"),
                        status=disb_data["status"],
                        proposed_by=coord_u.id if coord_u else None,
                        approved_by=admin_u.id if admin_u else None,
                        approved_at=comp_time,
                        created_at=comp_time - timedelta(hours=1),
                    )
                    session.add(disb)
                    await session.flush()

                    # Corresponding immutable ledger entry (negative debit)
                    ledger_debit = FundLedger(
                        campaign_id=camp.id,
                        entry_type=LedgerEntryTypeEnum.DISBURSEMENT.value,
                        amount_paisa=-disb_data["amount_paisa"],
                        disbursement_id=disb.id,
                        note=f"Disbursement paid for {disb_data['category']}: {disb_data['purpose'][:60]}",
                        created_by=admin_u.id if admin_u else None,
                        created_at=comp_time,
                    )
                    session.add(ledger_debit)

        invalidate_fund_summary_cache()
        print("Seeded Relief Fund: 3 campaigns, 30 demo donations, 3 sample disbursements with matching ledger entries.", flush=True)

        # 11. Seed Realistic In-App Notifications for Demo Users
        vol_u = user_map.get("volunteer@sahayog.test")
        sample_notifications = [
            # Citizen
            {
                "user": citizen_user,
                "type": "incident_update",
                "title": "Report SG-0001 Verified by Command",
                "body": "Your incident report for Itahari Ward 4 has been verified. Volunteer teams and relief resources are dispatched.",
                "link": "/citizen/track?id=SG-0001",
                "is_read": False,
                "hours_ago": 1,
            },
            {
                "user": citizen_user,
                "type": "weather_alert",
                "title": "Monsoon Flash Flood Warning - Koshi Basin",
                "body": "Department of Hydrology warns of elevated river levels across Sunsari and Morang. Stay on high alert.",
                "link": "/alerts",
                "is_read": False,
                "hours_ago": 4,
            },
            {
                "user": citizen_user,
                "type": "info",
                "title": "Clean Water Point Established",
                "body": "Nepal Red Cross Society has activated a mobile clean water distribution point at Itahari Stadium.",
                "link": "/citizen/resources",
                "is_read": True,
                "hours_ago": 12,
            },
            {
                "user": citizen_user,
                "type": "info",
                "title": "Relief Contribution Confirmed",
                "body": "Thank you for supporting Sahayog AI Relief Fund. Your electronic receipt has been generated.",
                "link": "/citizen/donations",
                "is_read": True,
                "hours_ago": 24,
            },
            # Volunteer
            {
                "user": vol_u,
                "type": "task_assigned",
                "title": "Urgent Mission Assigned: Swiftwater Evacuation",
                "body": "You have been assigned to task TS-0001 in Itahari Ward 4. 25 people awaiting evacuation.",
                "link": "/volunteer",
                "is_read": False,
                "hours_ago": 2,
            },
            {
                "user": vol_u,
                "type": "info",
                "title": "Field Equipment Staged at Depot",
                "body": "Life vests, rope harnesses, and first aid supplies are ready for pickup at Prakashpur Depot.",
                "link": "/volunteer",
                "is_read": False,
                "hours_ago": 5,
            },
            {
                "user": vol_u,
                "type": "weather_alert",
                "title": "Weather Alert: Severe Lightning Forecast",
                "body": "Maintain safety protocols during water rescue missions. Thunderstorms forecast along Koshi highway corridor.",
                "link": "/volunteer/map",
                "is_read": True,
                "hours_ago": 14,
            },
            # Coordinator
            {
                "user": coord_u,
                "type": "incident_alert",
                "title": "Critical Priority Crisis Reported (SG-0021)",
                "body": "Flash flood in Dhangadhi Ward 2 affecting 75 residents. Immediate water purification and rescue boats needed.",
                "link": "/coordinator/incidents",
                "is_read": False,
                "hours_ago": 1,
            },
            {
                "user": coord_u,
                "type": "resource_alert",
                "title": "Resource Low Stock Warning: Water Kits",
                "body": "Clean water inventory at Dharan Municipal Depot fell to 18 units (threshold: 20 units).",
                "link": "/coordinator/resources",
                "is_read": False,
                "hours_ago": 3,
            },
            {
                "user": coord_u,
                "type": "task_update",
                "title": "Volunteer Ramesh Gurung En Route",
                "body": "Volunteer accepted dispatch mission TS-0001 and is proceeding to Itahari Ward 4 locus.",
                "link": "/coordinator/tasks",
                "is_read": True,
                "hours_ago": 6,
            },
            # Admin
            {
                "user": admin_u,
                "type": "audit_alert",
                "title": "Audit Ledger Integrity Verified",
                "body": "Daily cryptographic ledger audit passed: 25 incidents, 30 relief donations, and 3 disbursements verified.",
                "link": "/admin/audit",
                "is_read": False,
                "hours_ago": 2,
            },
            {
                "user": admin_u,
                "type": "user_alert",
                "title": "Pending Volunteer Verification",
                "body": "New field volunteer application submitted with EMT certification. Review credentials in User Management.",
                "link": "/admin/users",
                "is_read": False,
                "hours_ago": 8,
            },
        ]

        now_utc = datetime.now(timezone.utc)
        for notif_data in sample_notifications:
            target_user = notif_data["user"]
            if not target_user:
                continue
            # Check if exists
            stmt = select(Notification).where(
                Notification.user_id == target_user.id,
                Notification.title == notif_data["title"]
            )
            res = await session.execute(stmt)
            existing_notif = res.scalar_one_or_none()
            if not existing_notif:
                n_obj = Notification(
                    user_id=target_user.id,
                    type=notif_data["type"],
                    title=notif_data["title"],
                    body=notif_data["body"],
                    link=notif_data.get("link"),
                    is_read=notif_data["is_read"],
                    channel_results={"in_app": "delivered"},
                    created_at=now_utc - timedelta(hours=notif_data.get("hours_ago", 0)),
                )
                session.add(n_obj)

        print("Seeded realistic notifications for Demo Citizen, Volunteer, Coordinator, and Admin.", flush=True)

        await session.commit()
    print("Database seeding completed successfully.", flush=True)


if __name__ == "__main__":
    asyncio.run(seed_database())
