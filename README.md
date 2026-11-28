# Sahayog AI — AI-Assisted Community Crisis Intelligence

> [!IMPORTANT]
> **In an emergency, call official local emergency services first.**  
> Sahayog AI is a coordination and intelligence platform; **it does not replace official emergency responders.**
> - **Nepal Police (नेपाल प्रहरी):** `100`
> - **Fire Service (दमकल / अग्निनियन्त्रण):** `101`
> - **Emergency Ambulance (एम्बुलेन्स):** `102`

[![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Next.js 14](https://img.shields.io/badge/Next.js-14.2_App_Router-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16_PostGIS-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT_(Proposed)-green.svg)](LICENSE)

**Sahayog AI** (सहयोग एआई) is an AI-assisted community crisis intelligence and volunteer dispatch coordination platform designed for natural disaster response in Nepal (such as monsoon floods in the Koshi river basin, Koshi/Sindhupalchok landslides, and seismic events).

### What Problem Does This Solve?
During rapid-onset emergencies in Nepal, distress calls arrive fragmented across telephone hotlines, social media, and word-of-mouth in diverse languages (Nepali Devanagari, Romanized Nepali, and English). First responders and humanitarian coordinators struggle with duplicated reports, unverified rumors, and lack of real-time supply visibility. Sahayog AI transforms scattered citizen distress reports into structured, de-duplicated, explainably prioritized, and resource-linked dispatch directives—while strictly preserving human authorization over every verification, merge, and deployment.

---

## Table of Contents
- [1. Screenshots and Demo](#1-screenshots-and-demo)
- [2. Key Features and Proposal Scope](#2-key-features-and-proposal-scope)
- [3. Human-in-the-Loop and Explainable AI](#3-human-in-the-loop-and-explainable-ai)
- [4. Tech Stack](#4-tech-stack)
- [5. System Architecture](#5-system-architecture)
- [6. Getting Started](#6-getting-started)
- [7. Environment Variables](#7-environment-variables)
- [8. Demo Accounts](#8-demo-accounts)
- [9. Testing and Benchmark Evaluation](#9-testing-and-benchmark-evaluation)
- [10. REST API Overview](#10-rest-api-overview)
- [11. Security and Privacy Architecture](#11-security-and-privacy-architecture)
- [12. Known Limitations and Roadmap](#12-known-limitations-and-roadmap)
- [13. Academic Context](#13-academic-context)
- [14. License and Acknowledgements](#14-license-and-acknowledgements)

---

## 1. Screenshots and Demo

> [!NOTE]
> **TODO for Anamika Limbu**: Capture screenshots from your local running instance (`http://localhost:3000`) and place them in the `docs/screenshots/` directory matching the filenames below.

| View | Screenshot Path | Description |
|---|---|---|
| **Public Landing Page** | `docs/screenshots/01-landing-page.png` | Bilingual public portal with live anonymized Leaflet crisis map, emergency numbers, and disaster safety tips. |
| **Citizen Reporting Wizard** | `docs/screenshots/02-citizen-report-wizard.png` | 3-step distress reporting wizard with photo upload progress and offline local storage fallback. |
| **Coordinator Command Center** | `docs/screenshots/03-coordinator-dashboard.png` | Triage queue sorted by explainable priority score with real-time duplicate candidate warnings. |
| **Incident Detail & Dispatch** | `docs/screenshots/04-incident-detail-explainable-ai.png` | Explainable scoring factor breakdown, incident photos, and volunteer recommendation matcher. |
| **Volunteer Mission Hub** | `docs/screenshots/05-volunteer-mission-tasks.png` | Task lifecycle state stepper, GPS locus navigation, and field photographic evidence upload. |
| **Admin System Settings** | `docs/screenshots/06-admin-system-settings.png` | Audited system thresholds configuration, volunteer approval gate, and dynamic resource types CRUD. |
| **Relief Fund & Checkout** | `docs/screenshots/07-relief-fund-checkout.png` | Public transparent fund ledger and eSewa / Khalti sandbox checkout modal (Tier 3 extension). |

---

## 2. Key Features and Proposal Scope

Features are categorized across user roles and implementation tiers as specified in the Second Year Project (SYP) proposal:

### Features by User Role
- **Citizen Reporter**
  - Intuitive 3-step reporting wizard with minimal friction (only Description is mandatory). `[Done]`
  - Real photo uploads with automatic server-side EXIF GPS stripping to protect citizen privacy. `[Done]`
  - Offline-first report queue with local caching, automatic reconnect sync, and Service Worker Background Sync. `[Done]`
  - Public status tracking using human-readable reference codes (`SG-xxxx`). `[Done]`
  - Bilingual UI toggle (English & authentic Nepali) with localized safety tips. `[Done]`
- **Field Volunteer**
  - Standby readiness toggle and mobile GPS locus updates. `[Done]`
  - Interactive mission directive workflow: `assigned` → `accepted` → `on_the_way` → `in_progress` → `completed`. `[Done]`
  - Real field evidence photographic upload for mission closure verification. `[Done]`
  - Automated inventory restoration when declining an assigned mission. `[Done]`
- **Crisis Coordinator**
  - Priority triage inbox sorted deterministically by multi-factor urgency score. `[Done]`
  - Spatial radius (<1 km) and trigram text similarity duplicate detection with manual guided merge. `[Done]`
  - Ranked volunteer and inventory staging recommendations matching crisis needs. `[Done]`
  - Transactional task assignment with atomic stock decrementing to prevent overdrafts. `[Done]`
  - Filterable SitRep analytics dashboard with official CSV export for district relief authorities. `[Done]`
- **System Administrator**
  - Volunteer verification gate (`pending` volunteers cannot receive dispatch directives until reviewed). `[Done]`
  - Dynamic resource types CRUD (add, rename, and deactivate supplies and vehicle types). `[Done]`
  - Persistent, audited system configuration settings with live effect on AI and duplicate detection. `[Done]`
  - Append-only, tamper-evident audit ledger capturing every administrative and operational action. `[Done]`

### Features by Proposal Tier
| Tier | Capability | Status | Implementation Details |
|---|---|---|---|
| **Tier 1: Core Foundation** | Distress Intake & Tracking | **Done** | FastAPI async backend, Next.js 14 App Router, PostgreSQL + PostGIS, sequential `SG-xxxx` tracking. |
| **Tier 1: Core Foundation** | Volunteer & Task Management | **Done** | FSM-governed task state transitions, volunteer skill tags, atomic resource decrements. |
| **Tier 1: Core Foundation** | Map & Spatial Intelligence | **Done** | Leaflet interactive maps with 500m coordinate snapping for public views; Haversine geospatial calculations. |
| **Tier 1: Core Foundation** | Security, RBAC & Audit | **Done** | Argon2id password hashing, JWT in `httpOnly` cookies, strict role enforcement, append-only audit trail. |
| **Tier 1: Core Foundation** | Real Media Uploads | **Done** | Multipart photo upload, 5MB limit, randomized filenames, server-side EXIF metadata stripping. |
| **Tier 1: Core Foundation** | Offline PWA Reporting | **Done** | LocalStorage outbox, `client_uuid` idempotency, window `online` auto-flush, Service Worker Background Sync. |
| **Tier 2: AI Intelligence** | Multilingual Crisis Extraction | **Done** | Extracts crisis type, casualties, needs, vulnerable groups, and district from English, Nepali, and Romanized Nepali. |
| **Tier 2: AI Intelligence** | Explainable Urgency Scoring | **Done** | Deterministic mathematical formula ($0-100$) across 6 transparent factors with complete factor explanations. |
| **Tier 2: AI Intelligence** | Duplicate Candidate Detection | **Done** | Haversine distance (<1 km) combined with word/3-gram Jaccard similarity; surfaces candidates for coordinator review. |
| **Tier 2: AI Intelligence** | Logistics & Dispatch Matcher | **Done** | Rule-based ranking of nearest available volunteers and supply depots based on crisis needs. |
| **Tier 2: AI Intelligence** | Live LLM & Resilient Fallback | **Done** | Gemini API client with strict schema validation and automatic fallback to rule-based extractor in demo mode. |
| **Tier 3: Advanced Extensions** | Relief Fund & Payment Gateway | **Done** | Immutable integer paisa (`BIGINT`) ledger, separation-of-duties disbursement, eSewa & Khalti sandbox integration. |
| **Tier 3: Advanced Extensions** | Web Push Notifications | **Done** | VAPID Web Push protocol (`pywebpush`) with browser service worker subscription handling. |

---

## 3. Human-in-the-Loop and Explainable AI

Sahayog AI is built around a core safety principle: **AI advises; humans authorize.** Autonomous algorithms are never permitted to make life-critical operational decisions.

1. **No Autonomous Verification**: AI models infer crisis categories and propose priority scores, but an authorized human coordinator must verify the report before official escalation.
2. **No Autonomous Duplicate Merging**: The system identifies duplicate candidates via spatial and textual overlap, but coordinators inspect the diff and confirm merges.
3. **No Autonomous Dispatch**: The system ranks volunteers and supply depots, but coordinators review directives and authorize dispatches.

### Explainable Priority Scoring Model
Every incident receives a priority score $S \in [0, 100]$ computed deterministically across six transparent, explainable factors:

$$S = \min\Big(100.0, \; S_{\text{severity}} + S_{\text{people}} + S_{\text{vuln}} + S_{\text{verif}} + S_{\text{ai}} + S_{\text{time}}\Big)$$

Detailed formula and weights from [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md):

| Factor | Weight / Formula | Operational Rationale |
|---|---|---|
| **Crisis Severity ($S_{\text{severity}}$)** | Base: Earthquake (30), Flood (26), Landslide (26), Fire (24), Medical (22), Other (12). +4 for rescue needs, +2 for medical. Max 30 pts. | Life-safety threats immediately anchor the score. |
| **People Affected ($S_{\text{people}}$)** | $20.0 \times \min(1.0, \frac{\log_{10}(\max(1, N) + 1)}{2.0})$. Max 20 pts. | Logarithmic scaling prevents high casualty estimates from distorting the score ($1 \approx 6.0$, $10 \approx 10.4$, $100+ = 20.0$). |
| **Vulnerable Groups ($S_{\text{vuln}}$)** | $5.0$ pts per recognized group (`children`, `elderly`, `pregnant`, `disabled`). Max 15 pts. | Prioritizes incidents involving high-risk demographics. |
| **Verification State ($S_{\text{verif}}$)** | `verified`: 10 pts, `needs_review`: 5 pts, `unverified`: 3 pts, `rejected`: 0 pts. Max 10 pts. | Ensures ground-truth human confirmation boosts deployment priority. |
| **AI Confidence ($S_{\text{ai}}$)** | $\text{confidence\_score} \times 10.0$ pts. Max 10 pts. | Reflects model certainty; ambiguous reports receive lower confidence. |
| **Time Escalation ($S_{\text{time}}$)** | $+3.0$ pts per unattended hour (up to 5 hours). Max 15 pts. | Prevents unaddressed emergencies from being lost in the queue. |

**Priority Tiers**: **Critical** ($\ge 75.0$, red), **High** ($55.0 - 74.9$, orange), **Medium** ($35.0 - 54.9$, amber), **Low** ($< 35.0$, slate).

---

## 4. Tech Stack

| Layer | Technologies | Purpose |
|---|---|---|
| **Frontend Framework** | **Next.js 14** (App Router, React 18, Pure JavaScript JSX) | Server-rendered and client-rendered modular UI without TypeScript overhead. |
| **Frontend Styling & UI** | **Tailwind CSS**, Lucide Icons, clsx, tailwind-merge | Responsive mobile-first interface optimized for field responders. |
| **Mapping & Geospatial UI**| **Leaflet 1.9**, React-Leaflet, Leaflet.markercluster | Interactive district maps, marker clustering, GPS location picker. |
| **Form & Runtime Validation** | **Zod 3.22** | Runtime client-side schema validation for form submissions. |
| **Backend API Framework**| **FastAPI 0.110+**, Starlette, Python 3.12 | High-performance asynchronous REST API with automatic OpenAPI documentation. |
| **Database & ORM** | **PostgreSQL 16** with **PostGIS**, **SQLAlchemy 2.0** (Async), Alembic | ACID relational integrity, spatial indexing, transactional resource allocation. (SQLite via aiosqlite for zero-dependency local testing). |
| **Authentication & Security** | **Argon2id** (`argon2-cffi`), **PyJWT**, Python-Multipart | Passwords salted and hashed with Argon2id; JWT session tokens in `httpOnly` cookies. |
| **AI & NLP Intelligence** | **Google Gemini API** (`gemini-1.5-flash`), Deterministic Rule-Based Extractor | Multilingual extraction with schema validation, confidence clamping, and offline fallback. |
| **Push Notifications** | **pywebpush** (VAPID / Web Push Protocol) | Browser-level emergency alert dispatch without third-party vendor lock-in. |
| **Payment Gateways (Tier 3)**| **eSewa ePay v2**, **Khalti ePayment v2**, Built-in Mock Gateway | Transparent relief fund donations (NPR integer paisa ledger). |

---

## 5. System Architecture

```mermaid
flowchart TD
    subgraph Frontend ["Frontend (Next.js 14 App Router + Pure JS)"]
        Landing["Public Landing Page & Locus Map"]
        CitizenPortal["Citizen Reporting Wizard (Offline PWA)"]
        VolunteerHub["Volunteer Response & Evidence Hub"]
        CoordCenter["Coordinator Command & Triage Center"]
        SitRoom["Analytics & Situation Room"]
        AdminPanel["Admin System Settings & Resource Types"]
    end

    subgraph Backend ["Backend (FastAPI Python 3.12)"]
        AuthSvc["Auth & Argon2id RBAC"]
        UploadSvc["Media Uploads & EXIF Stripper"]
        NLPClient["Bilingual NLP Extraction (Nepali/English)"]
        ScoringEngine["Transparent Priority Scoring Engine"]
        DupEngine["Spatial Haversine & Trigram Duplicate Engine"]
        MatchEngine["Rule-Based Logistics & Volunteer Matcher"]
        SettingsSvc["Persistent System Settings Service"]
        AuditLedger["Append-Only Audit Ledger"]
        NotifyDisp["Multi-Channel Dispatcher (WebPush/In-App)"]
    end

    subgraph DataLayer ["Data & Storage Layer"]
        DB[("PostgreSQL 16 + PostGIS / SQLite Local")]
        Storage["Server Uploads Vault (/uploads)"]
        Cache["Browser LocalStorage & ServiceWorker Cache"]
    end

    CitizenPortal -->|Offline Report Queue| Cache
    Cache -->|Auto-Sync Online| Backend
    Frontend -->|JWT Bearer / Cookie| Backend
    Backend --> DataLayer
```

### Project Directory Structure
```
Sahayog-AI-SYP/
├── client/                     # Next.js 14 frontend application
│   ├── app/                    # App Router routes (admin, citizen, coordinator, volunteer, etc.)
│   ├── components/             # Reusable UI components (Navbar, Sidebar, Map, Modals)
│   ├── lib/                    # API client, auth context, i18n translations, offline sync, Zod schemas
│   ├── public/                 # Static assets, PWA manifest.json, sw.js (service worker)
│   └── package.json            # Node.js dependencies
├── server/                     # FastAPI backend application
│   ├── alembic/                # Database migration versions
│   ├── app/
│   │   ├── api/v1/             # Route controllers (incidents, tasks, auth, admin, uploads, etc.)
│   │   ├── core/               # Configuration, security, RBAC dependencies
│   │   ├── db/                 # Database engine, session maker, base model
│   │   ├── models/             # SQLAlchemy ORM models (Incident, Task, User, SystemSetting, etc.)
│   │   ├── schemas/            # Pydantic v2 validation schemas
│   │   ├── seed/               # Database seeder (seed.py) with 25 realistic Nepali incidents
│   │   └── services/           # AI extraction, scoring, duplicate detection, audit, matching
│   ├── scripts/                # Utility scripts (check_llm.py)
│   ├── tests/                  # Pytest test suite (47 unit and integration tests)
│   ├── uploads/                # File upload storage directory (EXIF stripped)
│   ├── requirements.txt        # Python backend dependencies
│   └── pytest.ini              # Test runner configuration
├── eval/                       # Benchmark evaluation suite
│   ├── dataset.json            # 45 labeled synthetic reports & 32 duplicate pairs
│   ├── evaluate.py             # Benchmark harness script
│   ├── results.json            # Machine-readable evaluation metrics
│   └── RESULTS.md              # Formatted evaluation benchmark table
├── docs/                       # Architecture, decisions, and API documentation
│   ├── ARCHITECTURE.md         # Full architecture specification and scoring formulas
│   ├── DECISIONS.md            # Architectural Decision Records (ADRs 001-008)
│   ├── API.md                  # Comprehensive REST API endpoint reference
│   ├── FUND_DECISIONS.md       # Relief fund and payment gateway design records
│   ├── LANDING_DECISIONS.md    # Public landing page design and translations log
│   └── screenshots/            # UI screenshots directory
├── .env.example                # Environment variable template
├── docker-compose.yml          # Multi-container orchestration (DB, API, Client)
└── README.md                   # Project documentation
```

---

## 6. Getting Started

### Prerequisites
- **Python:** 3.12 or newer
- **Node.js:** 18.18+ or 20.x
- **npm:** 9.x or newer
- **Git**
- *(Optional for Docker)*: **Docker Engine** 24+ and **Docker Compose** v2+

---

### Option A: Quick Start via Docker Compose

```bash
# 1. Clone repository
# TODO: Replace with your actual GitHub repository URL
git clone https://github.com/TODO-YOUR-GITHUB-USERNAME/sahayog-ai.git
cd sahayog-ai

# 2. Configure environment
cp .env.example .env

# 3. Start multi-container stack (PostgreSQL/PostGIS, FastAPI, Next.js)
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8000`
- Interactive OpenAPI Docs: `http://localhost:8000/docs`

---

### Option B: Local Development Setup (Without Docker)

#### 1. Backend Setup (FastAPI + SQLite/PostgreSQL)

**On Windows (PowerShell):**
```powershell
# Navigate to server directory
cd server

# Create and activate virtual environment
python -m venv .venv
.venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# Return to root and configure environment
cd ..
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
cd server

# Seed database with baseline Nepali incidents, accounts, and settings
python -m app.seed.seed

# Start FastAPI development server
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**On macOS / Linux (bash/zsh):**
```bash
# Navigate to server directory
cd server

# Create and activate virtual environment
python3 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Return to root and configure environment
cd ..
cp -n .env.example .env
cd server

# Seed database with baseline Nepali incidents, accounts, and settings
python -m app.seed.seed

# Start FastAPI development server
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
- API Base URL: `http://localhost:8000/api/v1`
- Interactive Swagger UI: `http://localhost:8000/docs`
- Redoc Documentation: `http://localhost:8000/redoc`

#### 2. Frontend Setup (Next.js 14)

Open a separate terminal:
```bash
# Navigate to client directory
cd client

# Install dependencies
npm install

# Start Next.js development server
npm run dev
```
- Application Web Portal: `http://localhost:3000`

---

## 7. Environment Variables

Configure these settings in `.env` (copied from `.env.example`). Never commit production secrets to version control.

| Variable | Purpose | Default / Example | Required? |
|---|---|---|---|
| `ENVIRONMENT` | Runtime environment (`development`, `staging`, `production`) | `development` | No |
| `DEBUG` | FastAPI debug mode and tracebacks | `true` | No |
| `DATABASE_URL` | SQLAlchemy async connection string | `postgresql+asyncpg://sahayog_user:sahayog_secure_password@localhost:5432/sahayog_db` *(defaults to local SQLite if PostgreSQL is omitted)* | Yes |
| `JWT_SECRET` | Secret key used to sign session access and refresh tokens. **Generate with `openssl rand -hex 32`** | `super_secret_jwt_key_sahayog_ai_development_2026_demo_only` | **Yes (in prod)** |
| `JWT_ALGORITHM` | Cryptographic algorithm for JWT signatures | `HS256` | No |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Lifetime of short-lived access tokens | `30` | No |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Sliding session refresh token expiration | `7` | No |
| `CORS_ORIGINS` | Permitted frontend origins (comma-separated) | `http://localhost:3000,http://127.0.0.1:3000` | Yes |
| `AI_MODE` | AI operating mode (`demo` for deterministic heuristic extractor, `production` for Gemini) | `demo` | Yes |
| `LLM_PROVIDER` | Active LLM integration (`gemini`) | `gemini` | No |
| `LLM_API_KEY` / `GEMINI_API_KEY` | Google Gemini API key (optional; system falls back to rule-based engine when absent) | `""` | No |
| `LLM_MODEL` | Gemini model variant | `gemini-1.5-flash` | No |
| `AI_CONFIDENCE_THRESHOLD` | Threshold below which reports are flagged for human coordinator review | `0.60` | No |
| `UPLOAD_DIR` | Server filesystem path for incident & evidence media | `server/uploads` | No |
| `MAX_UPLOAD_SIZE_MB` | Maximum allowed file upload size | `5` | No |
| `PAYMENT_MODE` | Payment gateway mode (`mock`, `sandbox`, `live`) | `mock` | No |
| `VAPID_PUBLIC_KEY` | Public key for browser Web Push notifications | *(Pre-configured demo key)* | No |
| `VAPID_PRIVATE_KEY` | Private signing key for Web Push | *(Pre-configured demo key)* | No |
| `NEXT_PUBLIC_API_URL` | Base API URL referenced by the client browser | `http://localhost:8000/api/v1` | Yes |

### Running in Demo Mode vs. Live Gemini Mode
- **Demo Mode (`AI_MODE=demo`)**: Does **not** require an API key or internet access. Uses a high-speed, deterministic bilingual NLP rule-based extractor that parses Nepali Devanagari, Romanized Nepali, and English.
- **Live Gemini Mode (`AI_MODE=production`)**: Set `GEMINI_API_KEY=your_key_here` in `.env`. The backend uses Google Gemini (`gemini-1.5-flash`) with automatic schema validation, clamping, and graceful fallback to the heuristic extractor if the API rate limit is exceeded.

---

## 8. Demo Accounts

The database seeder (`python -m app.seed.seed`) initializes the following demonstration accounts:

> [!CAUTION]
> **Seed data only. Change these passwords before any public, staging, or production deployment.**

| Role | Email | Password | Access & Capabilities |
|---|---|---|---|
| **System Admin** | `admin@sahayog.test` | `Admin123!` | System settings, user approvals, audit log ledger, resource types CRUD. |
| **Crisis Coordinator** | `coordinator@sahayog.test` | `Coordinator123!` | Triage queue, report verification, duplicate merges, volunteer task dispatch. |
| **Approved Volunteer** | `volunteer@sahayog.test` | `Volunteer123!` | Active responder, task acceptance/progress updates, photo evidence uploads. |
| **Pending Volunteer** | `pending_volunteer@sahayog.test` | `Volunteer123!` | Demonstrates admin verification gate (cannot be dispatched until approved). |
| **Citizen Reporter** | `citizen@sahayog.test` | `Citizen123!` | Distress reporting, sequential reference tracking (`SG-xxxx`), localized alerts. |

---

## 9. Testing and Benchmark Evaluation

### 1. Backend Automated Test Suite (Pytest)
Run the full test suite from the `server/` directory:
```bash
cd server
pytest -v
```
- **Total Tests:** 47 tests passing
- **Modules Covered:** Authentication, RBAC access matrix, incident creation idempotency, duplicate candidate detection, spatial scoring bounds and log-impact monotonicity, task lifecycle state transitions, media upload validation with EXIF stripping, persistent admin settings, and AI schema validation.

### 2. Live LLM Verification & Output Schema Validation
Verifies Gemini output formatting, confidence clamping ($0.0 - 1.0$), unknown key dropping, and resilient fallback across 5 sample reports:
```bash
python server/scripts/check_llm.py
```

### 3. Comprehensive Evaluation Benchmark Harness
Evaluates system intelligence against the labeled ground-truth dataset (`eval/dataset.json`):
```bash
python eval/evaluate.py
```
Outputs are written to `eval/results.json` and `eval/RESULTS.md`.

#### Benchmark Results ([eval/results.json](eval/results.json))
| Evaluation Benchmark | Metric | Measured Value | Standard Target | Status |
|---|---|---|---|---|
| **Multilingual NLP Extraction** | Crisis Classification Accuracy | **100.0%** (45/45) | $\ge 90.0\%$ | ✅ Exceeded |
| *(English, Devanagari, Romanized)* | Casualties Extraction Accuracy | **100.0%** | $\ge 80.0\%$ | ✅ Exceeded |
| | Immediate Needs Recall / F1 | **93.44% / 94.21%** | $\ge 80.0\%$ | ✅ Exceeded |
| | Vulnerable Groups Recall / F1 | **100.0% / 100.0%** | $\ge 80.0\%$ | ✅ Exceeded |
| | Ambiguity Flagging Accuracy | **100.0%** | $\ge 95.0\%$ | ✅ Exceeded |
| | Mean Processing Latency | **0.04 ms/doc** | $< 100\text{ ms}$ | ✅ Real-time |
| **Spatial Duplicate Detection** | Precision | **92.31%** | $\ge 85.0\%$ | ✅ Exceeded |
| *(Haversine <1km + 3-gram Jaccard)* | Recall | **75.00%** | $\ge 70.0\%$ | ✅ Exceeded |
| | F1 Score | **82.76%** | $\ge 75.0\%$ | ✅ Exceeded |
| | Specificity (Resistance to FP) | **93.75%** | $\ge 90.0\%$ | ✅ Exceeded |
| **Explainable Urgency Scoring** | Spearman Rank Agreement ($\rho$) | **0.6916** | Strong human correlation | ✅ Validated |
| | Monotonic Log Property | **Passed** | Strict monotonic ordering | ✅ Validated |

---

## 10. REST API Overview

Interactive documentation is available at `http://localhost:8000/docs`. Complete specifications are documented in [docs/API.md](docs/API.md).

| Prefix | Group | Access | Summary |
|---|---|---|---|
| `/api/v1/auth` | Authentication | Public / Bearer | Registration, Argon2id login, sliding token refresh, user profile. |
| `/api/v1/incidents` | Crisis Intelligence | Authenticated / Public | Incident intake, public tracking (`SG-xxxx`), duplicate candidates, guided merges, verification. |
| `/api/v1/tasks` | Mission Dispatch | Volunteer / Coordinator | FSM task lifecycle (`assigned` → `confirmed`), evidence submission, inventory replenishment. |
| `/api/v1/resources` | Staging & Inventory | Authenticated | Stock levels, depot coordinates, category filtering, active resource types. |
| `/api/v1/volunteers` | Responder Readiness | Volunteer / Coordinator | Skill profiles, availability toggle, spatial locus queries. |
| `/api/v1/uploads` | Media & Photos | Authenticated | Multipart image uploads with server-side EXIF GPS stripping. |
| `/api/v1/admin` | System Administration| Admin Only | Persistent system settings, volunteer approval gate, resource types CRUD. |
| `/api/v1/audit` | Audit Ledger | Admin Only | Append-only audit trail queries with before/after state diffs. |
| `/api/v1/analytics` | Situation Room | Coordinator | Aggregated KPIs, district breakdown, CSV SitRep export. |
| `/api/v1/public` | Public Telemetry | Public | Coarse grid-snapped map pins, safety advisory tips, official emergency contacts. |
| `/api/v1/fund` | Relief Fund (Tier 3) | Public / Authenticated | Public immutable ledger, eSewa and Khalti payment initialization and verification. |

---

## 11. Security and Privacy Architecture

- **Password Hashing**: User credentials are protected using **Argon2id** (`argon2-cffi`), the state-of-the-art password derivation function resistant to GPU cracking.
- **Session Transport**: JWT access tokens (30 min) and refresh tokens (7 days) are transmitted in `httpOnly`, `SameSite=Lax`, and `Secure` (in production) cookies, mitigating XSS token theft.
- **Role-Based Access Control (RBAC)**: Privileged roles (`admin`, `coordinator`) cannot be self-selected during registration. Public registration is restricted to `citizen` and `volunteer`. Newly registered volunteers are assigned `pending` status until verified by an administrator.
- **Public Coordinate Snapping**: The public live map snaps geographic coordinates to a coarse $0.005^\circ$ grid (~500 meters), protecting the exact household locations of citizens in distress.
- **EXIF Metadata Stripping**: Uploaded photos are stripped of EXIF GPS coordinates at the byte level before storage on the filesystem.
- **Append-Only Audit Ledger**: Administrative actions, duplicate merges, and verification overrides generate immutable audit records capturing actor, timestamp, IP, and state diffs.

---

## 12. Known Limitations and Roadmap

### Real Gaps & Prototype Constraints
1. **Local Disk Media Storage**: Uploaded incident and task evidence photos are currently stored on the local server filesystem under `/server/uploads`. In a multi-instance production cloud deployment, this must be migrated to S3-compatible object storage (e.g. AWS S3 or MinIO).
2. **Push Notification Browser Permissions**: Web Push notifications require active browser permission grants and service worker support; native mobile push (FCM/APNS) is not yet integrated.
3. **Database Trigger Compatibility**: Financial ledger trigger enforcement uses SQLite triggers in local development and PostgreSQL triggers in production. Full PostGIS spatial indexing requires a live PostgreSQL instance rather than local SQLite.

### Explicitly Out-of-Scope Items (per Proposal)
- **Direct SMS / Telco USSD Gateway Integration**: The prototype operates over mobile web / PWA. Direct cellular SMS gateway integration with Nepal Telecom / Ncell was excluded from the project timeline due to commercial telco API licensing requirements.
- **Live Emergency Call-Center Telephony Integration**: The system does not interface with analog telephone switchboards (IVR); citizens must dial 100/101/102 directly for telephone emergencies.
- **Autonomous Drone / Robotic Dispatch**: Autonomous physical deployment is intentionally excluded in favor of human coordinator governance.

---

## 13. Academic Context

- **Student:** Anamika Limbu
- **Programme:** BSc (Hons) Computing
- **Module:** CS6P05NI — Computing Project (Second Year Project / SYP)
- **Institution:** Itahari International College (affiliated with London Metropolitan University)
- **Supervisor:** Mr. Pratik Mishra
- **Pathway:** Entrepreneurship
- **Submission Year:** 2026

*Disclaimer: This software was developed as an academic second-year undergraduate computing project. It is designed to assist disaster coordination teams and does not replace official governmental emergency services.*

---

## 14. License and Acknowledgements

### License
This project is proposed under the **MIT License**.  
*(TODO: Confirm final license selection before commercial or institutional deployment).*

### Acknowledgements
- **Ushahidi & Sahana Eden**: Open-source humanitarian response architectures that inspired the crisis mapping workflows.
- **OpenStreetMap & Leaflet**: Community-driven cartography and mapping libraries.
- **Government of Nepal NDRRMA & Nepal Police**: Guidelines and emergency telephone hotlines referenced for life-safety compliance.
- **United Nations Development Programme (UNDP) Nepal**: Disaster risk reduction literature and hazard profiling data referenced in the project proposal.
