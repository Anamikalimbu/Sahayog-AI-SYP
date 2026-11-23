# Architectural Decision Records (ADR) — Relief Fund & Payment Gateway

This document logs architectural, security, and financial design choices for the **Relief Fund and Payment Gateway** module of **Sahayog AI**.

---

## 1. Project Proposal & Scope Context

### ADR-FUND-001: Extension Beyond Original SYP Proposal (Tier 3 / Optional)
- **Context:** The core Second Year Project (SYP) specification covers disaster reporting, AI NLP extraction, priority scoring, spatial duplicate clustering, and volunteer dispatch (Tier 1 & Tier 2).
- **Decision:** The Relief Fund module is classified as an **Advanced Extension (Tier 3 / Optional)**.
- **Guarantee:** It integrates with the existing database, auth, RBAC, audit logs, notifications, and i18n, but **does not break or modify any core crisis intelligence or dispatch functionality**.
- **Prototype Mode:** Defaults to prototype mode (`PAYMENT_MODE=mock` or `sandbox`). No real monetary transactions take place. A persistent demo banner is displayed whenever `PAYMENT_MODE != live`.

---

## 2. Financial Integrity & Data Modeling

### ADR-FUND-002: Integer Paisa (BIGINT) Monetary Model
- **Context:** Floating point arithmetic introduces rounding errors ($0.1 + 0.2 \neq 0.3$) that are unacceptable in accounting and financial ledgers.
- **Decision:** All monetary values are strictly represented as **integer paisa** in 64-bit integers (`BIGINT` in SQL):
  $$\text{NPR } 1.00 = 100 \text{ paisa}$$
  - Minimum donation: NPR 10 = 1,000 paisa
  - Default preset: NPR 1,000 = 100,000 paisa
  - Maximum donation: NPR 500,000 = 50,000,000 paisa
- **UI Formatting:** Formatted to rupees exclusively at the presentation layer using `Intl.NumberFormat('en-NP', { style: 'currency', currency: 'NPR' })` and authentic Devanagari numerals for Nepali locale.

### ADR-FUND-003: Append-Only Immutable Fund Ledger (`fund_ledger`)
- **Context:** Mutable balances and counters are vulnerable to race conditions, double counting, and unauthorized manipulation.
- **Decision:**
  1. The table `fund_ledger` is the **single source of truth** for all balances.
  2. Running balances are derived mathematically:
     $$\text{Balance} = \sum_{\text{in}} \text{amount\_paisa} - \sum_{\text{out}} \text{amount\_paisa}$$
  3. **Zero Mutation Rule:** `UPDATE` and `DELETE` queries on `fund_ledger` are strictly prohibited. Corrections must be made as compensating adjustment ledger entries.
  4. **Database Trigger Enforcement:**
     - In PostgreSQL: `BEFORE UPDATE OR DELETE` plpgsql trigger raises an exception.
     - In SQLite (local dev fallback): `BEFORE UPDATE` and `BEFORE DELETE` triggers raise `RAISE(FAIL, ...)`.

---

## 3. Payment Gateway Integrations & Documentation Sources

### ADR-FUND-004: Payment Gateways and Official Documentation
- **Nepal Wallet Dominance:** International merchant acquirers (such as Stripe) do not currently support direct merchant registration for entities operating exclusively in Nepal. The primary payment methods in Nepal are digital wallets (eSewa and Khalti).
- **Official Documentation Followed:**
  1. **eSewa ePay v2 (Sandbox):**
     - Docs: [https://developer.esewa.com.np/pages/Epay](https://developer.esewa.com.np/pages/Epay)
     - Test Base URL: `https://rc-epay.esewa.com.np/api/epay/main/v2/form`
     - Verification URL: `https://rc.esewa.com.np/api/epay/transaction/status/`
     - Test Merchant Code: `EPAYTEST`
     - Signature: HMAC-SHA256 signature generated over `total_amount,transaction_uuid,product_code`.
  2. **Khalti ePayment v2 (Sandbox):**
     - Docs: [https://docs.khalti.com/khalti-epayment/](https://docs.khalti.com/khalti-epayment/)
     - Test Base URL: `https://a.khalti.com/api/v2/epayment/initiate/`
     - Lookup URL: `https://a.khalti.com/api/v2/epayment/lookup/`
     - Authorization: `Key <test_secret_key>`
  3. **MockProvider (Built-in Zero-Dependency Gateway):**
     - Provides an interactive simulated payment interface with instant Success, Failure, and Pending triggers.
     - Enables 100% offline testing, demo walkthroughs, and CI test execution without requiring network access or external credentials.

---

## 4. Payment Security & Verification Flow

### ADR-FUND-005: Server-Side Authoritative Verification
- **Context:** Attackers can tamper with client-side redirect query parameters (e.g. altering `status=success` or modifying amount).
- **Decision:**
  1. **The browser never decides payment outcome.** Redirects back to `/donate/result?ref=...` only prompt the server to perform an asynchronous backend verification lookup.
  2. Succeeded state is only committed after the backend directly verifies the transaction with the payment gateway API.
  3. **Strict Validation:** If the verified gateway amount or reference differs by even 1 paisa from what the server stored in `donations`, the payment is flagged as `flagged` and no ledger entry is created.
  4. **Idempotency:** A unique constraint on `(provider, provider_txn_id)` combined with `SELECT ... FOR UPDATE` row locks prevents duplicate ledger credits from replayed webhooks or repeated browser refreshes.

---

## 5. Governance & Separation of Duties

### ADR-FUND-006: Disbursement Approval Separation of Duties
- **Context:** Financial abuse prevention requires that no single individual can unilaterally request and approve disbursements from relief funds.
- **Decision:**
  - Coordinators and Admins may **propose** disbursements (`disbursement:propose`).
  - Only Admins may **approve** and mark disbursements as paid (`disbursement:approve`).
  - **Separation Constraint:** If `proposed_by == approved_by`, the API rejects the request with HTTP `409 Conflict`.
  - Every proposed, approved, or rejected disbursement generates an immutable audit log record.

---

## 6. Privacy & Public Transparency

### ADR-FUND-007: Anonymity and PII Protection
- **Context:** Public transparency requires visible ledger accounting, but donor personal information (email, phone, IP hash) must remain confidential.
- **Decision:**
  1. Donors may select "Donate Anonymously". Their name is displayed publicly as "Anonymous Donor" / "गुमनाम सहयोगी".
  2. Donor emails are used solely for transactional receipts and are visible only to authorized system administrators.
  3. Public ledger endpoints expose only: Date, In/Out Type, Amount, Category, Purpose, and linked Crisis Incident.
  4. Public donor messages are capped at 140 characters and sanitized against profanity and XSS.
