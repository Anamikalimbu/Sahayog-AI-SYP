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

- **Frontend Web Application:** [http://localhost:3000](http://localhost:3000)
- **FastAPI Documentation (Swagger UI):** [http://localhost:8000/docs](http://localhost:8000/docs)
- **API Health Check:** [http://localhost:8000/health](http://localhost:8000/health)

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

---

## 6. Architecture & Implementation Decisions

See [`docs/ARCHITECTURE.md`](file:///c:/Users/anami/OneDrive/Desktop/Sahayog%20AI%20SYP/docs/ARCHITECTURE.md), [`docs/DECISIONS.md`](file:///c:/Users/anami/OneDrive/Desktop/Sahayog%20AI%20SYP/docs/DECISIONS.md), and [`docs/LANDING_DECISIONS.md`](file:///c:/Users/anami/OneDrive/Desktop/Sahayog%20AI%20SYP/docs/LANDING_DECISIONS.md) for detailed architectural documentation:
- **ADR-001:** PostgreSQL 16 + PostGIS over MongoDB (spatial querying, ACID transactions for resource allocations, relational integrity).
- **ADR-002:** Frontend in pure JavaScript (`.jsx` / `.js`) with Zod runtime schemas and JSDoc `@typedef` type contracts instead of TypeScript.
- **ADR-003:** Self-registration restricted to Citizen and Volunteer roles only; Volunteers require admin approval; Coordinators/Admins provisioned by Admin.
- **ADR-004:** Dual authentication transport: HTTP-only secure cookies + Bearer token support with Argon2id password hashing and sliding refresh tokens.
- **ADR-005:** Dual-language internationalization (English & authentic Nepali translations).
- **ADR-LP-001:** Dedicated `#about` section detailing Nepal's crisis vulnerabilities and Human-in-the-Loop guarantee.
- **ADR-LP-002:** Public contact feedback form with honeypot bot trap and IP rate limiting.
- **ADR-LP-003:** Accessible "View as list" alternative alongside Leaflet crisis map (WCAG 2.1 AA).
- **ADR-LP-004:** ~500m grid coordinate snapping on public incident maps to prevent PII/location leakage.
- **ADR-LP-005:** 100% offline fallback data (`frontend/lib/fallbackData.js`) ensuring the landing page never crashes during connectivity outages.

---

## 7. Public Landing Page & Emergency Information

- **Live Landing Page:** [http://localhost:3000/](http://localhost:3000/)
- **About Sahayog AI:** [http://localhost:3000/about](http://localhost:3000/about)
- **Privacy Policy:** [http://localhost:3000/privacy](http://localhost:3000/privacy)
- **Active Crisis Bulletins:** [http://localhost:3000/alerts](http://localhost:3000/alerts)
- **Forgot Password Recovery:** [http://localhost:3000/forgot-password](http://localhost:3000/forgot-password)
- **Nepal Emergency Hotlines (Verified):**
  - **Nepal Police:** `100`
  - **Fire Service (Damkal):** `101`
  - **Emergency Ambulance:** `102`

### Role Portals & Add-On Modules:
- **Citizen Portal:**
  - Dashboard: `/citizen`
  - Report Crisis: `/citizen/report`
  - My Reports: `/citizen/reports`
  - Track Status: `/citizen/track`
  - Community Safety Alerts: `/citizen/alerts`
  - Community Relief Resources & Shelters: `/citizen/resources`
  - Notifications & Profile: `/citizen/notifications`, `/citizen/profile`
- **Field Volunteer Portal:**
  - Task Directives: `/volunteer`
  - Interactive Task Map: `/volunteer/map`
  - Mission History: `/volunteer/history`
  - Notifications & Profile: `/volunteer/notifications`, `/volunteer/profile`
- **Coordinator Portal:**
  - Situation Room: `/coordinator`
  - Incident Intelligence Hub: `/coordinator/incidents`
  - Incident Triage Inspector: `/coordinator/incidents/[id]`
  - Task Dispatch: `/coordinator/tasks`
  - Resource Staging: `/coordinator/resources`
  - Analytics & Settings: `/coordinator/analytics`, `/coordinator/settings`
- **Admin Portal:**
  - Administration Overview: `/admin`
  - Master Incident Reports Oversight: `/admin/reports`
  - User & Volunteer Management: `/admin/users`
  - Department Management: `/admin/departments`
  - System Engine & AI Settings: `/admin/settings`
  - Immutable Audit Logs: `/admin/audit`
  - Security Notifications & Profile: `/admin/notifications`, `/admin/profile`

- **Public API Endpoints:**
  - `GET /api/v1/public/stats` (Active incidents, resolved count, resource totals)
  - `GET /api/v1/public/map` (Anonymized GeoJSON FeatureCollection with ~500m snapping)
  - `GET /api/v1/public/alerts` (Active emergency warnings & bulletins)
  - `GET /api/v1/public/safety-tips` (Earthquake, flood, landslide safety checklists)
  - `GET /api/v1/public/emergency-contacts` (Official national hotlines)
  - `POST /api/v1/public/contact` (Citizen inquiries & feedback)

---

## 8. REST API Documentation & Evaluation

- **Complete API Reference:** [`docs/API.md`](file:///c:/Users/anami/OneDrive/Desktop/Sahayog%20AI%20SYP/docs/API.md)
- **Evaluation Harness & Benchmarks:** Run `python eval/evaluate.py` to evaluate bilingual NLP extraction accuracy, mathematical scoring monotonicity, and spatial duplicate clustering. Results saved to `eval/results.json`.
- **Pytest Test Suite:** Run `pytest` to execute all 31 automated backend integration tests.
