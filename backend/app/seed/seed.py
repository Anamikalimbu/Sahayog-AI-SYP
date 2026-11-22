import asyncio
import os
import sys
from datetime import datetime, timedelta, timezone
import uuid

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.permissions import Role, ApprovalStatus
from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.models.department import Department
from app.models.user import User, VolunteerProfile
from app.models.public import (
    Incident,
    Resource,
    Alert,
    SafetyTip,
    EmergencyContact,
)


async def seed_database() -> None:
    """Idempotently seed the database with demo users, departments, and public data."""
    async with AsyncSessionLocal() as session:
        print("🌱 Seeding Sahayog AI database...")

        # 1. Departments
        departments = [
            {"code": "DRRM", "name": "Disaster Risk Reduction & Management", "description": "National DRRM coordination unit"},
            {"code": "NEOC", "name": "National Emergency Operations Center", "description": "24/7 central emergency monitoring"},
            {"code": "RED_CROSS", "name": "Nepal Red Cross Society", "description": "Humanitarian relief and medical support"},
        ]
        dept_map = {}
        for d_data in departments:
            res = await session.execute(select(Department).where(Department.code == d_data["code"]))
            dept = res.scalars().first()
            if not dept:
                dept = Department(
                    id=uuid.uuid4(),
                    code=d_data["code"],
                    name=d_data["name"],
                    description=d_data["description"],
                )
                session.add(dept)
                await session.flush()
            dept_map[d_data["code"]] = dept.id

        now = datetime.now(timezone.utc)

        # 2. Demo Users
        demo_users = [
            {
                "email": settings.BOOTSTRAP_ADMIN_EMAIL.lower(),
                "full_name": "Anamika Limbu",
                "password": settings.BOOTSTRAP_ADMIN_PASSWORD,
                "role": Role.ADMIN,
                "approval_status": ApprovalStatus.APPROVED,
                "is_active": True,
                "phone": "+977-9801000001",
                "department_id": dept_map.get("NEOC"),
            },
            {
                "email": "coordinator@sahayog.test",
                "full_name": "Anamika Limbu",
                "password": "CoordinatorPass2026!",
                "role": Role.COORDINATOR,
                "approval_status": ApprovalStatus.APPROVED,
                "is_active": True,
                "phone": "+977-9802000002",
                "department_id": dept_map.get("DRRM"),
            },
            {
                "email": "volunteer@sahayog.test",
                "full_name": "Anamika Limbu",
                "password": "VolunteerPass2026!",
                "role": Role.VOLUNTEER,
                "approval_status": ApprovalStatus.APPROVED,
                "is_active": True,
                "phone": "+977-9803000003",
                "skills": ["first_aid", "search_and_rescue", "water_rescue"],
                "vehicle_type": "4WD Vehicle",
            },
            {
                "email": "volunteer.pending@sahayog.test",
                "full_name": "Anamika Limbu",
                "password": "PendingPass2026!",
                "role": Role.VOLUNTEER,
                "approval_status": ApprovalStatus.PENDING,
                "is_active": True,
                "phone": "+977-9804000004",
                "skills": ["medical_triage", "nepali_translation"],
                "vehicle_type": "Motorcycle",
            },
            {
                "email": "citizen@sahayog.test",
                "full_name": "Anamika Limbu",
                "password": "CitizenPass2026!",
                "role": Role.CITIZEN,
                "approval_status": ApprovalStatus.NOT_REQUIRED,
                "is_active": True,
                "phone": "+977-9805000005",
            },
            {
                "email": "deactivated@sahayog.test",
                "full_name": "Anamika Limbu",
                "password": "Deactivated2026!",
                "role": Role.CITIZEN,
                "approval_status": ApprovalStatus.NOT_REQUIRED,
                "is_active": False,
                "phone": "+977-9806000006",
            },
            {
                "email": "locked@sahayog.test",
                "full_name": "Anamika Limbu",
                "password": "LockedUser2026!",
                "role": Role.CITIZEN,
                "approval_status": ApprovalStatus.NOT_REQUIRED,
                "is_active": True,
                "failed_login_count": 5,
                "locked_until": now + timedelta(minutes=15),
                "phone": "+977-9807000007",
            },
        ]

        for u_data in demo_users:
            res = await session.execute(select(User).where(User.email == u_data["email"]))
            user = res.scalars().first()
            if not user:
                hashed = hash_password(u_data["password"])
                user = User(
                    id=uuid.uuid4(),
                    email=u_data["email"],
                    full_name=u_data["full_name"],
                    password_hash=hashed,
                    role=u_data["role"],
                    approval_status=u_data["approval_status"],
                    is_active=u_data["is_active"],
                    phone=u_data.get("phone"),
                    failed_login_count=u_data.get("failed_login_count", 0),
                    locked_until=u_data.get("locked_until"),
                    department_id=u_data.get("department_id"),
                    email_verified_at=now,
                )
                session.add(user)
                await session.flush()

                if u_data["role"] == Role.VOLUNTEER:
                    vol_profile = VolunteerProfile(
                        id=uuid.uuid4(),
                        user_id=user.id,
                        skills=u_data.get("skills", []),
                        vehicle_type=u_data.get("vehicle_type"),
                        is_available=True,
                    )
                    session.add(vol_profile)
            else:
                user.password_hash = hash_password(u_data["password"])
                user.failed_login_count = u_data.get("failed_login_count", 0)
                user.locked_until = u_data.get("locked_until")
                user.is_active = u_data["is_active"]
                user.token_version = 1
                user.role = u_data["role"]
                user.approval_status = u_data["approval_status"]
                await session.flush()

        # 3. Emergency Contacts (Nepal official responders)
        emergency_contacts = [
            {"name_en": "Nepal Police", "name_ne": "नेपाल प्रहरी", "number": "100", "priority": 1},
            {"name_en": "Fire Brigade", "name_ne": "दमकल (अग्निनियन्त्रक)", "number": "101", "priority": 2},
            {"name_en": "Ambulance Service", "name_ne": "एम्बुलेन्स सेवा", "number": "102", "priority": 3},
            {"name_en": "Traffic Police", "name_ne": "ट्राफिक प्रहरी", "number": "103", "priority": 4},
            {"name_en": "Armed Police Force (APF)", "name_ne": "सशस्त्र प्रहरी बल", "number": "1114", "priority": 5},
        ]
        for ec in emergency_contacts:
            res = await session.execute(select(EmergencyContact).where(EmergencyContact.number == ec["number"]))
            if not res.scalars().first():
                session.add(EmergencyContact(
                    id=uuid.uuid4(),
                    name_en=ec["name_en"],
                    name_ne=ec["name_ne"],
                    number=ec["number"],
                    priority=ec["priority"],
                    is_active=True,
                ))

        # 4. Safety Tips (Bilingual English & genuine Nepali)
        safety_tips = [
            {
                "hazard": "flood",
                "text_en": "Move immediately to higher ground. Avoid walking or driving through moving floodwaters.",
                "text_ne": "तुरुन्तै अग्लो ठाउँमा जानुहोस्। बगिरहेको बाढीको पानीमा हिँड्ने वा गाडी चलाउने नगर्नुहोस्।",
            },
            {
                "hazard": "flood",
                "text_en": "Turn off main electricity switches and gas supplies before evacuating.",
                "text_ne": "सुरक्षित ठाउँमा जानु अघि घरको मुख्य बिजुली र ग्यासको स्विच बन्द गर्नुहोस्।",
            },
            {
                "hazard": "flood",
                "text_en": "Keep emergency medicines, dry food, clean drinking water, and important documents in a waterproof bag.",
                "text_ne": "अत्यावश्यक औषधि, सुक्खा खाना, सफा पिउने पानी र मुख्य कागजातहरू वाटरप्रुफ झोलामा राख्नुहोस्।",
            },
            {
                "hazard": "landslide",
                "text_en": "Watch for sudden cracking sounds, tilting trees, or rapidly rising muddy water from slopes.",
                "text_ne": "भित्तो चर्केको आवाज, रूखहरू ढल्केको वा भिरालोबाट धमिलो पानी बगेको देखिए तुरुन्त सतर्क हुनुहोस्।",
            },
            {
                "hazard": "landslide",
                "text_en": "Evacuate downhill paths immediately if heavy rainfall persists in hilly areas.",
                "text_ne": "पहाडी भेगमा लगातार भारी वर्षा भएमा पहिरोको जोखिम भएका क्षेत्रबाट तुरुन्त अन्यत्र जानुहोस्।",
            },
            {
                "hazard": "landslide",
                "text_en": "Stay alert during nighttime storms when signs of earth movement are harder to spot.",
                "text_ne": "रातिको समयमा ठूलो पानी पर्दा पहिरोका संकेतहरू देख्न गाह्रो हुने हुँदा विशेष सतर्क रहनुहोस्।",
            },
            {
                "hazard": "earthquake",
                "text_en": "Drop, Cover, and Hold On. Protect your head and neck under sturdy furniture.",
                "text_ne": "झुक्नुहोस्, ओत लाग्नुहोस् र समात्नुहोस्। बलियो फर्निचर मुनि आफ्नो टाउको र घाँटी जोगाउनुहोस्।",
            },
            {
                "hazard": "earthquake",
                "text_en": "Stay away from glass windows, exterior walls, and tall unanchored shelves.",
                "text_ne": "सिसाका झ्याल, बाहिरी पर्खाल र अग्ला दराजहरूबाट टाढै रहनुहोस्।",
            },
            {
                "hazard": "earthquake",
                "text_en": "Do not use elevators during or immediately after ground tremors.",
                "text_ne": "भूकम्पको समयमा वा त्यसलगत्तै लिफ्टको प्रयोग कहिल्यै नगर्नुहोस्।",
            },
            {
                "hazard": "fire",
                "text_en": "Crawl low under smoke towards the nearest exit.",
                "text_ne": "धुवाँ भरिएको अवस्थामा भुइँतिर निहुरिएर नजिकको निकासतर्फ जानुहोस्।",
            },
            {
                "hazard": "general",
                "text_en": "Keep a battery-powered radio or fully charged mobile power bank for emergency updates.",
                "text_ne": "आपतकालीन जानकारीका लागि ब्याट्रीबाट चल्ने रेडियो वा चार्ज गरिएको पावरबैंक साथमा राख्नुहोस्।",
            },
            {
                "hazard": "general",
                "text_en": "Pre-arrange an agreed community meetup point with family members.",
                "text_ne": "विपद्का बेला परिवारका सदस्यहरू भेट हुने सुरक्षित ठाउँ पहिले नै तय गर्नुहोस्।",
            },
        ]
        for st in safety_tips:
            res = await session.execute(select(SafetyTip).where(SafetyTip.text_en == st["text_en"]))
            if not res.scalars().first():
                session.add(SafetyTip(
                    id=uuid.uuid4(),
                    hazard=st["hazard"],
                    text_en=st["text_en"],
                    text_ne=st["text_ne"],
                    is_active=True,
                ))

        # 5. Public Alerts
        alerts = [
            {
                "level": "critical",
                "title": "Severe Flash Flood Warning - Koshi River Basin",
                "body": "Saptakoshi river flow has exceeded danger marks. Low-lying settlements in Sunsari and Morang must move to designated shelters immediately.",
                "district": "Sunsari",
                "expires_at": now + timedelta(days=2),
            },
            {
                "level": "warning",
                "title": "Landslide Hazard Alert - Bhotekoshi & Sindhupalchok Corridors",
                "body": "Continuous monsoon rain has saturated mountain slopes along Araniko Highway. Commuters and riverside residents are advised to restrict movement.",
                "district": "Sindhupalchok",
                "expires_at": now + timedelta(days=3),
            },
            {
                "level": "warning",
                "title": "River Inundation Watch - Narayani Basin",
                "body": "Water levels rising above warning threshold near Devghat. Communities in Chitwan and Nawalparasi are urged to remain on high alert.",
                "district": "Chitwan",
                "expires_at": now + timedelta(days=2),
            },
            {
                "level": "info",
                "title": "Clean Water & Medical Relief Camp Established - Itahari",
                "body": "Nepal Red Cross Society has set up temporary safe drinking water distribution and medical first aid at Itahari Ward 4 Community Center.",
                "district": "Sunsari",
                "expires_at": now + timedelta(days=5),
            },
            {
                "level": "info",
                "title": "Weather Advisory - Eastern Hilly Region",
                "body": "Moderate to heavy rainfall expected over Sankhuwasabha and Taplejung for the next 48 hours. Local disaster units are deployed.",
                "district": "Sankhuwasabha",
                "expires_at": now + timedelta(days=2),
            },
            {
                "level": "warning",
                "title": "Highway Blockage Due to Mudslide - Mugling",
                "body": "Prithvi Highway is temporarily closed near Mugling due to mud deposition. Heavy clearing machinery is actively working.",
                "district": "Chitwan",
                "expires_at": now + timedelta(hours=18),
            },
        ]
        for al in alerts:
            res = await session.execute(select(Alert).where(Alert.title == al["title"]))
            if not res.scalars().first():
                session.add(Alert(
                    id=uuid.uuid4(),
                    level=al["level"],
                    title=al["title"],
                    body=al["body"],
                    district=al["district"],
                    expires_at=al["expires_at"],
                    is_active=True,
                ))

        # 6. Resources (15 simulated emergency supplies)
        resources = [
            {"resource_type": "Inflatable Rescue Boat", "quantity": 4, "availability": "available"},
            {"resource_type": "Medical First Aid Tent", "quantity": 6, "availability": "available"},
            {"resource_type": "High-Capacity Water Purification Unit", "quantity": 8, "availability": "allocated"},
            {"resource_type": "Emergency Generator 10kVA", "quantity": 5, "availability": "available"},
            {"resource_type": "Dry Food Rations (100-pack)", "quantity": 25, "availability": "available"},
            {"resource_type": "Emergency Shelter Tarpaulins (50-pack)", "quantity": 30, "availability": "available"},
            {"resource_type": "Search & Rescue Drone", "quantity": 3, "availability": "in_use"},
            {"resource_type": "4WD Rescue Ambulance", "quantity": 5, "availability": "allocated"},
            {"resource_type": "Satellite Communication Kit", "quantity": 4, "availability": "available"},
            {"resource_type": "Heavy Mud Clearing Excavator", "quantity": 2, "availability": "in_use"},
            {"resource_type": "Submersible Mud Dewatering Pump", "quantity": 12, "availability": "available"},
            {"resource_type": "Emergency Medical Stretchers", "quantity": 20, "availability": "available"},
            {"resource_type": "Thermal Rescue Blankets (200-pack)", "quantity": 15, "availability": "available"},
            {"resource_type": "Life Jackets (Class III PFD)", "quantity": 80, "availability": "available"},
            {"resource_type": "Mobile Water Tanker (5000L)", "quantity": 4, "availability": "allocated"},
        ]
        for r in resources:
            res = await session.execute(select(Resource).where(Resource.resource_type == r["resource_type"]))
            if not res.scalars().first():
                session.add(Resource(
                    id=uuid.uuid4(),
                    resource_type=r["resource_type"],
                    quantity=r["quantity"],
                    availability=r["availability"],
                    is_active=True,
                ))

        # 7. 25 Synthetic Verified Incidents Across Nepal
        # (Real approximate coordinates spread across Eastern, Central, and Western Nepal)
        incidents = [
            # Sunsari & Morang
            {"crisis_type": "flood", "district": "Sunsari", "lat": 26.6667, "lon": 87.2833, "sev": "critical", "st": "verified"},
            {"crisis_type": "flood", "district": "Sunsari", "lat": 26.6520, "lon": 87.2710, "sev": "high", "st": "in_progress"},
            {"crisis_type": "medical", "district": "Sunsari", "lat": 26.8120, "lon": 87.2840, "sev": "medium", "st": "verified"},
            {"crisis_type": "flood", "district": "Morang", "lat": 26.4525, "lon": 87.2718, "sev": "high", "st": "verified"},
            {"crisis_type": "fire", "district": "Morang", "lat": 26.6410, "lon": 87.3520, "sev": "low", "st": "resolved"},
            # Sindhupalchok
            {"crisis_type": "landslide", "district": "Sindhupalchok", "lat": 27.9500, "lon": 85.8833, "sev": "critical", "st": "in_progress"},
            {"crisis_type": "landslide", "district": "Sindhupalchok", "lat": 27.8810, "lon": 85.7510, "sev": "high", "st": "verified"},
            {"crisis_type": "flood", "district": "Sindhupalchok", "lat": 27.9120, "lon": 85.8120, "sev": "medium", "st": "resolved"},
            # Sankhuwasabha
            {"crisis_type": "landslide", "district": "Sankhuwasabha", "lat": 27.5333, "lon": 87.2167, "sev": "high", "st": "verified"},
            {"crisis_type": "flood", "district": "Sankhuwasabha", "lat": 27.4810, "lon": 87.1920, "sev": "medium", "st": "verified"},
            # Kathmandu Valley
            {"crisis_type": "flood", "district": "Kathmandu", "lat": 27.7172, "lon": 85.3240, "sev": "medium", "st": "verified"},
            {"crisis_type": "fire", "district": "Kathmandu", "lat": 27.7050, "lon": 85.3110, "sev": "low", "st": "resolved"},
            {"crisis_type": "medical", "district": "Lalitpur", "lat": 27.6710, "lon": 85.3210, "sev": "low", "st": "resolved"},
            {"crisis_type": "flood", "district": "Bhaktapur", "lat": 27.6710, "lon": 85.4298, "sev": "medium", "st": "verified"},
            # Kaski / Pokhara
            {"crisis_type": "landslide", "district": "Kaski", "lat": 28.2096, "lon": 83.9856, "sev": "medium", "st": "in_progress"},
            {"crisis_type": "flood", "district": "Kaski", "lat": 28.2310, "lon": 83.9920, "sev": "low", "st": "resolved"},
            # Chitwan & Gorkha
            {"crisis_type": "flood", "district": "Chitwan", "lat": 27.6833, "lon": 84.4333, "sev": "high", "st": "verified"},
            {"crisis_type": "landslide", "district": "Chitwan", "lat": 27.8120, "lon": 84.5510, "sev": "critical", "st": "in_progress"},
            {"crisis_type": "earthquake", "district": "Gorkha", "lat": 28.0000, "lon": 84.6333, "sev": "medium", "st": "resolved"},
            {"crisis_type": "landslide", "district": "Gorkha", "lat": 28.1120, "lon": 84.7210, "sev": "high", "st": "verified"},
            # Lamjung & Tanahun
            {"crisis_type": "landslide", "district": "Lamjung", "lat": 28.2333, "lon": 84.4000, "sev": "medium", "st": "verified"},
            {"crisis_type": "flood", "district": "Tanahun", "lat": 27.9500, "lon": 84.2833, "sev": "low", "st": "resolved"},
            # Jhapa & Ilam
            {"crisis_type": "flood", "district": "Jhapa", "lat": 26.6333, "lon": 87.9833, "sev": "medium", "st": "verified"},
            {"crisis_type": "landslide", "district": "Ilam", "lat": 26.9167, "lon": 87.9167, "sev": "medium", "st": "verified"},
            # Dhading
            {"crisis_type": "landslide", "district": "Dhading", "lat": 27.8667, "lon": 84.9000, "sev": "high", "st": "in_progress"},
        ]

        count_res = await session.execute(select(Incident))
        if len(count_res.scalars().all()) == 0:
            for inc in incidents:
                session.add(Incident(
                    id=uuid.uuid4(),
                    crisis_type=inc["crisis_type"],
                    district=inc["district"],
                    latitude=inc["lat"],
                    longitude=inc["lon"],
                    severity_label=inc["sev"],
                    status=inc["st"],
                    verification_state="verified",
                    created_at=now - timedelta(hours=len(incidents) % 24),
                    resolved_at=now if inc["st"] == "resolved" else None,
                ))

        await session.commit()
        print("✅ Database successfully seeded with demo accounts and simulated data.")


if __name__ == "__main__":
    asyncio.run(seed_database())
