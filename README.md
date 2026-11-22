# Sahayog AI (AI-Assisted Community Crisis Intelligence)

## 1. System Overview

Sahayog AI is a community crisis coordination platform designed for disaster response in Nepal (floods in the Terai/Koshi basin, landslides along mountain corridors, earthquakes, and urban fires).

### Core Principles
- **Human in the Loop**: AI assists coordinators with report structuring, confidence scoring, and duplicate detection; AI never auto-verifies or auto-dispatches.
- **Explainable Decisions**: Prioritisation and task matches expose explicit reasoning and confidence metrics.
- **Official Responders Complement**: *In an emergency, call local emergency services first (Nepal Police 100, Fire 101, Ambulance 102). Sahayog AI supports community coordination; it does not replace official emergency services.*
- **Strict Role-Based Access Control**: Minimal personal data exposure, double-submit CSRF, argon2id hashing, and an append-only audit trail.

---

## 2. Technology Stack

| Layer | Technology | Details |
|---|---|---|
| **Frontend** | **Next.js 14 (App Router) + React (JSX)** | JavaScript only (no TypeScript), Tailwind CSS, PWA, bilingual i18n (EN/NE), Leaflet mapping |
| **Backend** | **Python FastAPI REST API** | Versioned `/api/v1`, Pydantic v2 schemas, SQLAlchemy 2.x + Alembic, async, SlowAPI rate limiting |
| **Database** | **PostgreSQL + PostGIS** | Geospatial index (`geography(Point,4326)`), PostGIS proximity queries. Local SQLite fallback for non-containerized host dev |
| **Auth** | **JWT + Rotating Refresh Tokens** | httpOnly SameSite=Lax cookies, argon2id password hashing, CSRF double-submit, RBAC matrix |
| **Audit** | **Append-only Audit Log** | Sanitized metadata (passwords, tokens, and secrets strictly redacted) |

---

## 3. Quickstart

### Option A: One-Click Local Launcher (Windows)
Double-click `run_local.bat` or run:
```powershell
.\run_local.ps1
```
This automatically boots both the FastAPI backend (port 8000) and Next.js frontend (port 3000) in separate terminals with hot reload.

### Option B: Docker Compose
```bash
# 1. Copy environment variables
cp .env.example .env

# 2. Start all services
docker compose up --build
```
```

Services will be available at:
- **Web Application (Next.js)**: [http://localhost:3000](http://localhost:3000)
- **REST API (FastAPI Docs)**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Dev Email Outbox**: [http://localhost:8000/dev/outbox](http://localhost:8000/dev/outbox)
- **PostgreSQL + PostGIS**: `localhost:5432`

---

## 4. Running Locally Without Docker

### Prerequisites
- Python 3.12+ (or 3.14)
- Node.js 18+ and npm

### Backend Setup
```bash
# In workspace root:
cd backend
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
alembic upgrade head
python -m app.seed.seed
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
# Accessible at http://localhost:3000
```

---

## 5. Seed Demo Accounts

The database seeds automatically on first launch with idempotent test accounts:

| Role | Name | Email | Password | Status | Notes |
|---|---|---|---|---|---|
| **Admin** | Anamika Limbu | `admin@sahayog.test` | `SahayogAdmin2026!` | Active / Approved | System Administrator |
| **Coordinator** | Anamika Limbu | `coordinator@sahayog.test` | `CoordinatorPass2026!` | Active / Approved | DRRM Crisis Coordinator |
| **Volunteer** | Anamika Limbu | `volunteer@sahayog.test` | `VolunteerPass2026!` | Active / Approved | Field responder with skills |
| **Volunteer (Pending)**| Anamika Limbu | `volunteer.pending@sahayog.test` | `PendingPass2026!` | Active / Pending | Awaiting admin approval |
| **Citizen** | Anamika Limbu | `citizen@sahayog.test` | `CitizenPass2026!` | Active | Community reporter |
| **Deactivated** | Anamika Limbu | `deactivated@sahayog.test` | `Deactivated2026!` | Inactive | Deactivated state demo |
| **Locked** | Anamika Limbu | `locked@sahayog.test` | `LockedUser2026!` | Locked | 5 failed attempts lockout demo |

> ⚠️ **Notice**: Passwords shown above are for demonstration and grading only. In production deployments, change all passwords and set secure 32+ character secrets in `.env`.

---

## 6. Official Emergency Dispatch Numbers

- **Nepal Police**: `100`
- **Fire Brigade (दमकल)**: `101`
- **Ambulance Service**: `102`
- **Traffic Police**: `103`
- **Armed Police Force (APF)**: `1114`

> ⚠️ Always confirm local dispatch channels before field deployment in disaster zones.

---

## 7. Testing

### Run Backend Test Suite
```bash
python -m pytest backend/tests -v
```
Checks:
- Health and status endpoints
- Public stats aggregation
- Public map GeoJSON coordinates fuzzing & privacy protection (no personal data)
- Emergency contacts and bilingual safety checklists (English & Nepali)
- Contact form submission, rate limiting, and honeypot spam protection
- Password policy and Argon2id verification
- Access token claims and expiration
- CSRF double-submit token verification
- Audit log metadata sanitization
- RBAC permissions matrix consistency across all 4 roles
