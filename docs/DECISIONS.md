# Sahayog AI — Architectural Decision Records (ADRs)

## ADR-001: Primary Database Selection — PostgreSQL with PostGIS over MongoDB

### Context
Crisis response coordination requires:
1. Spatial intelligence: Querying incidents near resources, finding nearest approved volunteers, detecting duplicate incident reports within a spatial radius (e.g., 1 km) and temporal window (e.g., 24 hours).
2. Relational integrity: Incident verification, task assignment, volunteer capability tracking, resource inventory management (atomic inventory decrements during dispatch), and immutable audit logs.
3. System source of truth with strict transaction consistency (ACID).

### Decision
Use **PostgreSQL 16+ with PostGIS extension** exclusively. Do **not** use MongoDB.

### Consequences & Rationale
- **Native Spatial Indexing**: PostGIS provides production-grade `geography(Point, 4326)` columns, spatial indexing (GiST), and high-performance spatial operators (`ST_DWithin`, `ST_Distance`).
- **Data Integrity & Concurrency**: Resource allocation to tasks requires atomic transactions to prevent double allocation or inventory overdrafts under crisis conditions. Foreign key constraints enforce relational consistency between users, incidents, tasks, evidence, and audit logs.
- **Trigram Similarity**: PostgreSQL's `pg_trgm` extension enables efficient text similarity matching directly in SQL for duplicate detection alongside geospatial filters.
- **Semi-Structured AI Output**: Flexible LLM extraction payloads are stored natively in PostgreSQL `JSONB` columns without sacrificing relational guarantees for core entities.

---

## ADR-002: Frontend Language Choice — JavaScript (JSX) without TypeScript

### Context
The project specification requires Next.js (App Router) using standard JavaScript (`.jsx` / `.js`) without TypeScript files (`.ts` / `.tsx`) or `tsconfig.json`.

### Decision
Use `.jsx` for all React components and `.js` for utilities, hooks, and configuration. Configure `jsconfig.json` for `@/*` path aliases.

### Quality Mitigations for No Static Types
- **Zod Runtime Validation**: Implement Zod schemas (`lib/schemas/`) for all user input forms and API response payloads.
- **JSDoc Type Annotations**: Maintain `@typedef` and `@param` definitions in `lib/types.js` to ensure clear interface contracts.
- **Strict API Naming Consistency**: Maintain snake_case field naming directly matching backend Pydantic models across all frontend layers.

---

## ADR-003: User Self-Registration and Role-Based Access Control (RBAC)

### Context
Wireframe 3 includes a role selector during registration. In crisis management, permitting public self-selection of `admin` or `coordinator` roles poses a severe security risk.

### Decision
1. **Public Registration**: Users may only self-register as `citizen` or `volunteer`.
2. **Volunteer Verification Gate**: Newly registered volunteers receive `approval_status = "pending"`. They cannot be assigned crisis tasks until reviewed and approved by an administrator.
3. **Privileged Roles**: `admin` and `coordinator` roles cannot be self-registered. They can only be provisioned by an existing administrator through the Admin Panel.
4. **Wireframe Alignment**: The public registration page only presents Citizen and Volunteer options.

---

## ADR-004: Authentication and Session Security

### Context
The platform serves diverse users across desktop and mobile devices under varying network reliability.

### Decision
1. **JWT Strategy**: Short-lived access tokens (15–30 minutes) combined with sliding refresh tokens (7 days).
2. **Transport Security**: Store access and refresh tokens in `httpOnly`, `Secure` (in production), `SameSite=Lax` cookies, supplemented by JSON body token transmission for mobile/PWA API clients.
3. **Password Security**: Use Argon2id (`argon2-cffi`) for one-way password hashing with per-user salts.
4. **Role Enforcement**: Every backend API endpoint declares its allowed roles via reusable FastAPI dependencies. Frontend route guards and Next.js middleware prevent unauthorized page views with dedicated 403 Forbidden screens.

---

## ADR-005: Dual-Language Internationalization (English & Authentic Nepali)

### Context
Nepal crisis response requires immediate, clear communication for local citizens and multilingual coordination teams.

### Decision
1. Implement a persistent dual-language system (`en` and `ne`) across all public and internal interfaces.
2. Provide authentic, human-reviewed Nepali translations for all UI strings, alerts, and crisis categories rather than machine placeholders.
3. Store preferred language in user profile and sync with local browser storage.

---

## ADR-006: Incident Public Identifier & Client Idempotency

### Context
Crisis reports submitted under volatile network conditions (PWA or offline reconnect) risk multiple duplicate transmissions if re-sent by the client. Citizens also need a brief, memorable reference code.

### Decision
1. **Public Identifier Format**: Generate sequential, human-friendly codes in `SG-xxxx` format (e.g. `SG-0001`, `SG-0002`).
2. **Client UUID Idempotency**: Accept an optional `client_uuid` generated on the client device. If a report with the same `client_uuid` already exists, return the existing incident record without creating duplicate entries or re-queuing duplicate notifications.
3. **Asynchronous AI Ingestion**: The report endpoint persists the record, returns the `public_id` immediately, and dispatches AI processing to a background task so citizens are never delayed by LLM latency.

---

## ADR-007: Incident Reporting Field Requirements

### Context
The proposal states "no required fields" for maximal usability in distress situations, whereas wireframe 5 marks Crisis Type and Description with asterisks.

### Decision
1. Make **only Description required** (at least 5 characters).
2. Crisis Type is optional; if left unselected, the AI model classifies and infers the category automatically.
3. GPS coordinates are optional; users can type an address or landmark description without requiring GPS hardware or browser permission grants.

---

## ADR-008: Leaflet Map Integration in Next.js 14 App Router

### Context
Leaflet references browser-only globals (`window`, `navigator`) that fail during Next.js server-side static page pre-rendering.

### Decision
1. Dynamically import Leaflet components via `next/dynamic` with `ssr: false`.
2. Configure explicit image asset URLs for Leaflet marker icons to eliminate 404 missing asset issues in production builds.

