# Sahayog AI — REST API Documentation (`/api/v1`)

Sahayog AI exposes a structured RESTful API developed with FastAPI, Pydantic v2 schemas, and SQLAlchemy 2.x async ORM.

## Base URL
- Local Development: `http://localhost:8000/api/v1`
- Interactive OpenAPI Docs: `http://localhost:8000/docs`
- Redoc Reference: `http://localhost:8000/redoc`

---

## 1. Authentication & Session Management (`/auth`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Citizen and volunteer registration (Argon2id hashed) |
| `POST` | `/auth/login` | Public | Issues access token + sets `httpOnly` refresh cookie |
| `POST` | `/auth/demo-login` | Public (Dev / `DEMO_MODE`) | One-click rate-limited login for seeded demo accounts (`citizen`, `volunteer`, `coordinator`, `admin`) |
| `POST` | `/auth/refresh` | Cookie / Bearer | Sliding session refresh |
| `POST` | `/auth/logout` | Authenticated | Clears cookies and revokes active token |
| `GET` | `/auth/me` | Authenticated | Current user profile, role, and department metadata |

---

## 2. Crisis Incidents & Intelligence (`/incidents`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/incidents` | Authenticated | Submits report with client UUID idempotency, optional `media_urls`, & background AI |
| `GET` | `/incidents` | Authenticated | Paginated incident list (Role-filtered: Citizen vs Coordinator) |
| `GET` | `/incidents/map` | Public | Lightweight map pins (`id`, `lat`, `lon`, `priority_label`, `score`) |
| `GET` | `/incidents/track/{public_id}` | Public | Citizen lookup by human-readable `SG-xxxx` code (includes media photos) |
| `GET` | `/incidents/duplicates/candidates` | Coordinator | Spatial radius & trigram text similarity candidate pairs using system settings |
| `POST` | `/incidents/{primary_id}/merge/{dup_id}` | Coordinator | Executes coordinator-verified merge with audit trail |
| `POST` | `/incidents/{id}/reprocess-ai` | Coordinator | Re-triggers bilingual NLP extraction & scoring pipeline |
| `GET` | `/incidents/{id}/recommendations` | Coordinator | Rule-based ranked volunteer & staging resource recommendations |
| `GET` | `/incidents/{id}` | Authenticated | Full incident inspection, photos, & explainable factor breakdown |
| `GET` | `/incidents/{id}/timeline` | Authenticated | Chronological incident & task lifecycle timeline (actor roles anonymized for citizens) |
| `POST` | `/incidents/{id}/ai-feedback` | Coordinator | Submits per-field AI extraction accuracy feedback (audited) |
| `PATCH` | `/incidents/{id}` | Coordinator | Edits incident fields, notes, and priority override |
| `POST` | `/incidents/{id}/verify` | Coordinator | Confirms verification (+10 verification factor boost) |
| `POST` | `/incidents/{id}/reject` | Coordinator | Marks incident rejected/invalid (0 score boost) |

---

## 3. Mission Tasks & Field Directives (`/tasks`)

Governed by a strict finite state machine (`VALID_TASK_TRANSITIONS`):  
`assigned` ➔ `accepted` ➔ `on_the_way` ➔ `in_progress` ➔ `completed` ➔ `confirmed`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/tasks` | Coordinator | Dispatches mission, decrements resource stock transactionally |
| `GET` | `/tasks` | Authenticated | Filterable mission task registry |
| `GET` | `/tasks/{id}` | Authenticated | Mission details with evidence and resource allocations |
| `POST` | `/tasks/{id}/accept` | Volunteer | Volunteer commits to assigned mission |
| `POST` | `/tasks/{id}/reject` | Volunteer | Rejects task, automatically restores reserved resource inventory |
| `POST` | `/tasks/{id}/progress` | Volunteer | Transitions status (`on_the_way`, `in_progress`) |
| `POST` | `/tasks/{id}/evidence` | Volunteer | Uploads photo/text evidence (`TaskEvidence`) |
| `POST` | `/tasks/{id}/complete` | Volunteer | Submits mission for coordinator confirmation |
| `POST` | `/tasks/{id}/confirm` | Coordinator | Officially confirms resolution and marks terminal status |
| `POST` | `/tasks/{id}/cancel` | Coordinator | Cancels mission, transactionally restores allocated resources |

---

## 4. Resource Pool & Staging Hub (`/resources`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/resources` | Authenticated | Filter by category, location, and low stock status |
| `GET` | `/resources/types` | Authenticated | Lists active resource categories/types for forms |
| `POST` | `/resources` | Coordinator | Registers new resource pool or supply stockpile |
| `GET` | `/resources/{id}` | Authenticated | Specific resource pool inspection |
| `PATCH` | `/resources/{id}` | Coordinator | Updates stock levels, allocation thresholds, or coordinates |
| `DELETE` | `/resources/{id}` | Coordinator | Soft-deactivates resource pool |

---

## 5. Volunteer Force Readiness (`/volunteers`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/volunteers` | Coordinator | Lists approved volunteers with GPS locus and skill tags |
| `GET` | `/volunteers/me` | Volunteer | Fetches current volunteer profile and standby toggle |
| `PATCH` | `/volunteers/me` | Volunteer | Updates skills, vehicle type, GPS, or `is_available` flag |
| `GET` | `/volunteers/{user_id}`| Coordinator | Inspects single volunteer profile |

---

## 6. Multi-Channel Notifications (`/notifications`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/notifications` | Authenticated | User notification feed |
| `GET` | `/notifications/unread-count` | Authenticated | Badge counter for unread alerts |
| `POST` | `/notifications/{id}/read` | Authenticated | Marks single notification as read |
| `POST` | `/notifications/read-all` | Authenticated | Marks entire inbox as read |
| `POST` | `/notifications/subscribe` | Authenticated | Registers Web Push VAPID browser subscription |
| `POST` | `/notifications/test` | Authenticated | Fires multi-channel test notification |

---

## 7. Append-Only Tamper-Evident Audit Ledger (`/audit`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/audit` | Admin Only | Full audit log query with actor, action, and before/after diffs |

---

## 8. Situation Analytics & SitRep Export (`/analytics`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/analytics/summary` | Coordinator / Admin | SQL-aggregated response performance (`?from=&to=&district=`, max 1-year range): totals, status/crisis/district/severity breakdowns, daily trend, time-to-assign avg/median, duplicates merged, volunteer workload |
| `GET` | `/analytics/overview` | Coordinator | Aggregated KPIs, crisis type, district, and velocity metrics |
| `GET` | `/analytics/ai-accuracy` | Coordinator | Per-field AI extraction accuracy computed from coordinator feedback |
| `GET` | `/analytics/export/csv` | Coordinator | Streams official CSV crisis situation report download |
| `GET` | `/analytics/sitrep.pdf` | Coordinator | Generates single-page A4 PDF situation report (`?district=&from=&to=`) |

---

## 9. Real Media Uploads & Evidence Vault (`/uploads`)

Static files served securely at `GET /uploads/{filename}`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/uploads` | Authenticated | Multipart file upload (JPEG, PNG, WebP; max 5MB). Sanitizes filenames, strips EXIF GPS metadata for privacy, stores under `/server/uploads/`, and returns `{ url, file_path, filename }` |

---

## 10. Persistent System Settings & Admin Operations (`/admin`)

Full audit-trailed system configuration managed by administrators.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/admin/settings` | Admin Only | Retrieves current persistent system settings (`ai_confidence_threshold`, `duplicate_radius_meters`, `duplicate_window_hours`, `auto_approve_volunteers`, `rate_limit_max_per_min`, `audit_log_retention_days`, `demo_mode`) |
| `PUT` | `/admin/settings` | Admin Only | Updates persistent system settings with before/after audit logging |
| `GET` | `/admin/resource-types` | Admin Only | Lists all active and inactive resource types |
| `POST` | `/admin/resource-types` | Admin Only | Creates a new configurable resource type (`code`, `name`, `unit`) |
| `PUT` | `/admin/resource-types/{id}` | Admin Only | Updates or renames an existing resource type |
| `DELETE` | `/admin/resource-types/{id}` | Admin Only | Deactivates a resource type |
| `GET` | `/admin/alerts` | Admin Only | Lists hazard alerts filtered by `?status=draft\|published\|rejected` |
| `POST` | `/admin/alerts/ingest` | Admin Only | Runs `MockFloodSource` hazard ingestion to create draft-only alerts and notify admins (`fetched`, `created`, `skipped`) |
| `POST` | `/admin/alerts/{id}/approve` | Admin Only | Approves and publishes a draft alert with optional EN/NE copy edits (audited) |
| `POST` | `/admin/alerts/{id}/reject` | Admin Only | Rejects a draft alert with a required reason (audited; never shown publicly) |
| `POST` | `/admin/reset-demo-data` | Admin Only (Dev / `DEMO_MODE`) | Safely re-runs database seeding for demo sandbox reset (audited) |

