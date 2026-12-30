# Sahayog AI

Sahayog AI is an AI-assisted community crisis intelligence platform for Nepal. It helps citizens report incidents, coordinators verify and prioritize reports, volunteers complete response tasks, and administrators manage departments, resources, alerts, and relief funds.

The project contains a Next.js frontend and a FastAPI backend with a PostgreSQL/PostGIS database in Docker. A demo AI mode provides deterministic multilingual incident extraction without requiring an external API key.

## Features

- Citizen incident reporting with crisis type, location, people affected, needs, media, and offline draft support
- AI-assisted extraction, explainable incident priority scoring, duplicate rationale, and coordinator AI feedback analytics
- Chronological incident timeline for coordinators (full actor roles) and citizen tracking (`SG-xxxx`, anonymized)
- Public coordinate-snapped crisis map and admin-verified public safety alerts
- Automated hazard alert ingestion pipeline (`MockFloodSource` + pluggable `BipadSource`/`DhmSource` stubs) that creates draft-only alerts reviewed via `/admin/alerts/pending` before publishing
- SQL-aggregated Response Performance Analytics (`/analytics/summary`, `/coordinator/analytics`, `/admin/analytics`) with interactive accessible charts, sortable volunteer workload table, URL-synced filters, and CSV export
- Installable Progressive Web App (PWA) with dynamic manifest, versioned service worker caching, `/offline` fallback page, exponential-backoff offline report queue, and logout cache clearing
- Coordinator dashboards for verification, duplicate detection, department assignment, task dispatch, and single-page A4 Situation Report PDF/CSV export
- Volunteer dashboards for assigned missions, status updates, and evidence uploads
- Guided Demo Mode with one-click role logins, a dismissible 4-step tour banner, and admin demo data reset
- Role-based authentication for citizens, volunteers, coordinators, and administrators
- Resource, department, notification, audit, and analytics management
- Relief fund campaigns, donation tracking, and mock/sandbox eSewa and Khalti checkouts
- Web push notification support and accessible UI design system with dark mode

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 14, React 18, Tailwind CSS, Leaflet |
| Backend | Python 3.12, FastAPI, Pydantic, SQLAlchemy, Alembic |
| Database | PostgreSQL 16 + PostGIS, with SQLite fallback for local development |
| Authentication | JWT access and refresh tokens, Argon2 password hashing |
| Payments | Mock, eSewa sandbox, and Khalti sandbox modes |
| Testing | pytest and pytest-asyncio |

## Project Structure

```text
.
├── client/                 # Next.js frontend
│   ├── app/                # Pages and layouts
│   ├── components/         # Shared UI and map components
│   └── public/             # Static assets and service worker
├── server/                 # FastAPI backend
│   ├── app/
│   │   ├── api/v1/         # API routers
│   │   ├── core/           # Configuration, security, and authorization
│   │   ├── models/         # SQLAlchemy models
│   │   ├── schemas/        # Pydantic request and response models
│   │   ├── services/       # AI, matching, scoring, funds, and notifications
│   │   └── seed/           # Demo data seeder
│   ├── alembic/            # Database migrations
│   └── tests/              # Backend test suite
├── docs/screenshots/       # Screenshots for project report and presentation
├── docker-compose.yml      # PostgreSQL/PostGIS, API, and web services
└── .env.example            # Environment variable template
```

## Quick Start with Docker

### Prerequisites

- Docker Desktop
- Docker Compose

### 1. Configure the environment

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

The default `.env.example` values are suitable for local demo use.

### 2. Start the application

```powershell
docker compose up --build
```

The services are available at:

- Web application: http://localhost:3000
- API: http://localhost:8000
- Swagger documentation: http://localhost:8000/docs
- ReDoc documentation: http://localhost:8000/redoc
- PostgreSQL/PostGIS: `localhost:5432`

Docker Compose automatically applies database migrations and seeds demo users and incidents.

## Local Development without Docker

### Backend

```powershell
cd server
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Uses SQLite unless DATABASE_URL is set
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

To seed demo data:

```powershell
python -m app.seed.seed
```

### Frontend

```powershell
cd client
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL` to `http://localhost:8000/api/v1` when it is not already configured.

## Demo Accounts

Demo accounts are created by the seed script. These credentials are for local development only.

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@sahayog.test` | `Admin123!` |
| Coordinator | `coordinator@sahayog.test` | `Coordinator123!` |
| Volunteer | `volunteer@sahayog.test` | `Volunteer123!` |
| Citizen | `citizen@sahayog.test` | `Citizen123!` |

Additional approved and pending volunteer accounts are included in the demo seed.

## Environment Variables

Copy `.env.example` to `.env` and update values for your environment. Important groups include:

- `DATABASE_URL` - PostgreSQL or SQLite database connection
- `JWT_SECRET` and token expiration settings - authentication security
- `CORS_ORIGINS` - comma-separated frontend origins
- `AI_MODE` - `demo`, `gemini`, `openai`, or `anthropic`
- `ALERT_INGEST_ENABLED` - `true` or `false` (disabled by default; periodic flood telemetry polling into draft alerts)
- `DEMO_MODE` - `true` or `false` (disabled by default in production; allows `/auth/demo-login` when `true` or `ENVIRONMENT=development`)
- `LLM_API_KEY` / `GEMINI_API_KEY` - external LLM credentials
- `PAYMENT_MODE` - `mock`, `sandbox`, or `live`
- `NEXT_PUBLIC_API_URL` - frontend API base URL
- `VAPID_*` - web push notification keys

Do not use example secrets or sandbox credentials in production.

## Database Commands

From the `server` directory:

```powershell
alembic upgrade head
alembic downgrade -1
python -m app.seed.seed
```

In Docker, migrations and seeding run automatically before the API server starts.

## Running Tests

The backend has pytest tests and a direct integration test runner:

```powershell
cd server
pytest
```

Run the frontend unit tests (auth validation & offline PWA sync):

```powershell
cd client
npm test
```

Run the direct API smoke test:

```powershell
python tests/run_tests.py
```

The test runner uses an isolated SQLite database and removes it after completion.

## API Overview

The API is available under `/api/v1`. Main route groups include:

- `/auth` - registration, login, demo-login, refresh, and current user
- `/users` - user management
- `/departments` - departments and district assignments
- `/incidents` - incident creation, verification, triage, timeline, AI feedback, and updates
- `/resources` - emergency resource inventory
- `/volunteers` - volunteer profiles and matching
- `/tasks` - response task lifecycle
- `/notifications` - notification and push subscription management
- `/analytics` - SQL-aggregated response performance summary (`/analytics/summary`), operational overview, AI accuracy, CSV and PDF SitRep exports
- `/public` - public incidents, published non-expired alerts, safety tips, and map data
- `/fund` - campaigns, donations, checkouts, and relief fund ledger
- `/admin` - pending hazard alert ingestion/approval/rejection, system settings, demo data reset, and administration

Interactive API documentation is available at http://localhost:8000/docs.

## Production Notes

- Replace demo JWT, database, payment, LLM, and VAPID secrets.
- Change default seeded passwords.
- Set `ENVIRONMENT=production` and `DEBUG=false`.
- Use a managed PostgreSQL/PostGIS instance.
- Keep uploaded media on persistent or external object storage.
- Configure HTTPS for the frontend and API.
