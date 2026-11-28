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
# Includes: greenlet, aiosqlite, email-validator, fastapi, sqlalchemy, pydantic

# Run database migrations and seed baseline accounts & settings
python -m alembic upgrade head
python -m app.seed.seed

# Run test suite
pytest -v

# Start FastAPI server
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend (Next.js 14, JavaScript JSX):
```bash
cd client
npm install
npm run build   # Production build verification
npm run dev     # Starts Next.js development server at http://localhost:3000
```

---

## 6. Key Environment Variables

Configured in `.env` (copy from `.env.example`):

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `postgresql+asyncpg://sahayog:sahayog_secret@localhost:5432/sahayog_db` | Async SQLAlchemy PostgreSQL connection string |
| `AI_MODE` | `demo` | `demo` (uses deterministic bilingual heuristic extractor) or `production` |
| `LLM_API_KEY` / `GEMINI_API_KEY` | *(empty)* | Optional Google Gemini API key for live LLM extraction |
| `LLM_MODEL` | `gemini-1.5-flash` | Gemini model variant |
| `UPLOAD_DIR` | `server/uploads` | Directory where uploaded incident and evidence media are stored |
| `MAX_UPLOAD_SIZE_MB` | `5` | Maximum upload file size in megabytes |
| `CORS_ORIGINS` | `http://localhost:3000` | Allowed frontend origins |

---

## 7. System Evaluation & LLM Verification

### Run Comprehensive Benchmark Evaluation:
Evaluates multilingual extraction across 45 synthetic crisis reports (English, Nepali Devanagari, Romanized Nepali), 32 duplicate detection pairs, and Spearman rank urgency agreement.

```bash
python eval/evaluate.py
```
- Outputs machine-readable metrics: `eval/results.json`
- Generates defense-ready Markdown tables: `eval/RESULTS.md`

### Run Live LLM Verification & Schema Validation:
Runs 5 crisis reports through `GeminiLLMClient`, tests output clamping (0.0..1.0), drops unknown keys, validates against fixed schemas, and verifies resilient fallback.

```bash
python server/scripts/check_llm.py
```

---

## 8. Offline First & Progressive Web App (PWA)

- **Offline Outbox Queue:** Citizen reports submitted with no internet connectivity are safely stored in device `localStorage` with a unique `client_uuid` for idempotency.
- **Auto-Sync:** Triggers on browser `"online"` events and on app startup, automatically flushing queued distress calls.
- **Service Worker Background Sync:** Registers `sync-crisis-reports` via `public/sw.js` on supported browsers.
- **Queued Badge:** A persistent banner in the citizen interface alerts users of pending reports with an option for manual sync.
