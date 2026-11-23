# Sahayog AI (AI Assisted Community Crisis Intelligence)

> **Crisis response coordination platform for Nepal.**
> Second Year Project (SYP) at Itahari International College (LMU).

---

## 1. Important Public Safety Disclaimer

> [!IMPORTANT]
> **In an emergency, call local emergency services first.**
> Sahayog AI supports crisis coordination; **it does not replace official emergency responders.**
> - **Nepal Police:** `100`
> - **Fire Service (Damkal):** `101`
> - **Emergency Ambulance:** `102`

---

## 2. Core Principles
- **Human in the Loop:** AI assists; it never auto-verifies, auto-merges or auto-dispatches. Coordinators confirm all verifications, duplicate merges, and resource allocations.
- **Explainable:** Every AI output displays confidence metrics; every priority score shows its underlying weights and contributing factors.
- **PostgreSQL + PostGIS:** Native indexed geospatial queries (`geography(Point, 4326)`), transactional resource allocation, and full append-only audit trail.
- **Resilient & Offline-First:** Runs without an LLM API key using deterministic heuristics/mock data, and functions on mobile devices with an offline report queue.

---

## 3. Demo Credentials

The database comes pre-seeded with the following demo accounts:

| Role | Email | Password | Description |
|---|---|---|---|
| **System Admin** | `admin@sahayog.test` | `Admin123!` | Full user management, volunteer approvals, system settings |
| **Crisis Coordinator** | `coordinator@sahayog.test` | `Coordinator123!` | Verification, duplicate merge, task assignment, priority queue |
| **Field Volunteer** | `volunteer@sahayog.test` | `Volunteer123!` | Approved responder, task progress updates, evidence uploads |
| **Pending Volunteer** | `pending_volunteer@sahayog.test` | `Volunteer123!` | Under review; demonstrates admin approval gate |
| **Citizen Reporter** | `citizen@sahayog.test` | `Citizen123!` | Distress reporting, status tracking (`SG-xxxx`), localized alerts |

---

## 4. Quick Start (Single Command via Docker Compose)

```bash
# Clone and enter the directory
git clone https://github.com/your-org/sahayog-ai.git
cd sahayog-ai

# Copy environment variables
cp .env.example .env

# Start all services (Database + Backend API + Frontend)
docker compose up --build
```
---

## 5. Local Development Setup (Without Docker)

### Backend (Python 3.12+):
```bash
cd server
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Run migrations and seed data
python -m app.seed.seed

# Run tests
pytest -v

# Start FastAPI server
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend (Next.js 14, JavaScript JSX):
```bash
cd client
npm install
npm run dev
```