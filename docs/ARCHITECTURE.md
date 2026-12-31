# Sahayog AI — System Architecture & Technical Specifications

**Sahayog AI** is an AI-assisted community crisis intelligence and dispatch coordination web application designed for disaster relief in Nepal (Koshi Province & national coordination).

---

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Frontend ["Frontend (Next.js 14 App Router + Pure JS)"]
        Landing["Public Landing Page & Locus Map"]
        CitizenPortal["Citizen Reporting Wizard (Offline PWA)"]
        VolunteerHub["Volunteer Response & Evidence Hub"]
        CoordCenter["Coordinator Command & Triage Center"]
        SitRoom["Analytics & Situation Room"]
    end

    subgraph Backend ["Backend (FastAPI Python 3.12)"]
        AuthSvc["Auth & Argon2id RBAC"]
        NLPClient["Bilingual NLP Extraction (Nepali/English)"]
        ScoringEngine["Transparent Priority Scoring Engine"]
        DupEngine["Spatial Haversine & Trigram Duplicate Engine"]
        MatchEngine["Rule-Based Logistics & Volunteer Matcher"]
        AuditLedger["Append-Only Audit Ledger"]
        NotifyDisp["Multi-Channel Dispatcher (WebPush/SMS/In-App)"]
    end

    subgraph DataLayer ["Data & Storage Layer"]
        DB[("PostgreSQL 16 + PostGIS / SQLite Local")]
        Cache["Browser IndexedDB & ServiceWorker Cache"]
    end

    CitizenPortal -->|Offline Report Queue| Cache
    Cache -->|Auto-Sync Online| Backend
    Frontend -->|JWT Bearer / Cookie| Backend
    Backend --> DataLayer
```

---

## 2. Mathematical Priority Scoring Formula

The priority score $S \in [0, 100]$ is computed deterministically across six transparent, explainable factors:

$$S = \min\Big(100.0, \; S_{\text{severity}} + S_{\text{people}} + S_{\text{vuln}} + S_{\text{verif}} + S_{\text{ai}} + S_{\text{time}}\Big)$$

### Factor Breakdown & Weights:
1. **Urgency & Severity ($S_{\text{severity}}$, Max 30 pts)**:
   - Base Crisis Type: Earthquake ($30$), Flood ($26$), Landslide ($26$), Fire ($24$), Medical ($22$), Other ($12$).
   - Immediate Needs Booster: Rescue/Trapped ($+4$), Medical ($+2$) up to $30$ pts.
2. **People Affected ($S_{\text{people}}$, Max 20 pts)**:
   - Logarithmic impact curve:
     $$S_{\text{people}} = 20.0 \times \min\left(1.0, \frac{\log_{10}(\max(1, N) + 1)}{2.0}\right)$$
   - Scale: $1 \approx 6.0$, $10 \approx 10.4$, $50 \approx 17.1$, $100+ = 20.0$ pts.
3. **Vulnerable Demographics ($S_{\text{vuln}}$, Max 15 pts)**:
   - $5.0$ pts per recognized demographic category (`children`, `elderly`, `pregnant`, `disabled`).
4. **Verification State ($S_{\text{verif}}$, Max 10 pts)**:
   - `verified`: $10.0$ pts, `needs_review`: $5.0$ pts, `unverified`: $3.0$ pts, `rejected`: $0.0$ pts.
5. **AI Confidence Factor ($S_{\text{ai}}$, Max 10 pts)**:
   - $S_{\text{ai}} = \text{ai\_confidence} \times 10.0$ pts.
6. **Time Elapsed Escalation ($S_{\text{time}}$, Max 15 pts)**:
   - Unattended critical reports escalate urgency over time: $+3.0$ pts per hour unattended (up to $15.0$ pts).

### Categorical Priority Tiers:
- **Critical ($\ge 75.0$)**: Red-tier immediate deployment directive.
- **High ($55.0 - 74.9$)**: Urgent field staging within 2 hours.
- **Medium ($35.0 - 54.9$)**: Standard queue triage.
- **Low ($< 35.0$)**: Informational or resolved event.

---

## 3. Mission Task Finite State Machine

Task transitions are strictly validated in the database session (`409 Conflict` on illegal paths):

```mermaid
stateDiagram-v2
    [*] --> assigned: Coordinator Dispatches Mission
    assigned --> accepted: Volunteer Accepts
    assigned --> rejected: Volunteer Declines (Restores Stock)
    assigned --> cancelled: Coordinator Cancels (Restores Stock)

    accepted --> on_the_way: En Route to Locus
    accepted --> cancelled: Coordinator Cancels (Restores Stock)

    on_the_way --> in_progress: On-Site Rescue Active
    in_progress --> completed: Volunteer Uploads Evidence
    completed --> confirmed: Coordinator Approves Closure
    completed --> in_progress: Coordinator Requests Rework

    confirmed --> [*]: Terminal State
    cancelled --> [*]: Terminal State
```

---

## 4. Human-In-The-Loop Guarantees

1. **No Autonomous Verification**: AI suggests priority scores and normalized summaries, but every report must be confirmed by a human coordinator.
2. **No Autonomous Duplicate Merging**: The system detects duplicate candidates using spatial distance (<1km) and trigram similarity, but coordinators inspect the diff and execute the merge.
3. **No Autonomous Dispatch**: AI ranks volunteers and supplies, but coordinators review directives and issue assignments.
4. **No Autonomous Alert Publication**: Automated flood telemetry adapters (`MockFloodSource`, with `BipadSource`/`DhmSource` stubs) can only insert `status="draft"` alerts; public endpoints exclusively serve admin-approved, non-expired alerts.
5. **Official Emergency Disclaimer**: Persistent disclaimer banners and Nepal emergency numbers (100 Police, 101 Fire, 102 Ambulance) remain visible across the UI, including offline and error fallback views.
