# FlowDesk — System Architecture

## 1. Architectural Overview

FlowDesk is a full-stack service request management and workflow automation platform built with **Next.js (App Router)**, **GraphQL Yoga**, **Airtable**, **Auth.js v5 (GitHub OAuth)**, and **Zapier + Gmail**.

Because Airtable exposes a REST API rather than a native GraphQL endpoint—and enforces strict free-tier quotas (1,000 records/base, 1,000 API calls/month)—FlowDesk introduces a dedicated server-side **GraphQL + Service + Repository** architecture. This keeps all credentials off the browser, enforces strict schema validation and authorization, and minimizes upstream Airtable calls through caching and request deduplication.

```mermaid
flowchart TD
    subgraph Client["Client Layer (Browser — WCAG AAA 7:1 Contrast)"]
        LP["Landing Page (/)"]
        REQ["Public Intake Form (/request)"]
        TRK["Public Tracker (/track?ref=...)"]
        DASH["Admin Operations Console (/dashboard)"]
    end

    subgraph Edge["Next.js Server & Auth Boundary"]
        PROXY["Route Guard (src/proxy.ts)<br/>GitHub OAuth + Email Allowlist"]
        AUTH["Auth.js v5 (/api/auth/[...nextauth])"]
    end

    subgraph API["GraphQL & Domain Layer"]
        YOGA["GraphQL Yoga (/api/graphql)"]
        RES["Resolvers<br/>Context Auth + IP Rate Limit + Error Mapping"]
        SVC["RequestService (src/services/request.service.ts)<br/>Zod Validation + Audit Trail + Aggregations"]
        REPO["RequestRepository + Mapper<br/>Formula Escaping + Type Translation"]
        CLIENT["AirtableClient<br/>60s Read Cache + In-Flight Dedup + 429/5xx Backoff"]
    end

    subgraph External["External SaaS Services"]
        AT[("Airtable Base<br/>FLOWDESK - Operations Database<br/>Table: SERVICE REQUESTS")]
        VIEW["Filtered View: New Requests<br/>(Status = NEW)"]
        ZAP["Zapier Free (2-Step Zap)<br/>15-min Polling Trigger"]
        GMAIL["Gmail Action<br/>Send Operational Alert"]
    end

    LP --> REQ
    LP --> TRK
    REQ -->|"POST submitRequest"| YOGA
    TRK -->|"POST requestByPublicId"| YOGA
    DASH --> PROXY -->|"Verified Admin"| YOGA
    PROXY -.-> AUTH

    YOGA --> RES --> SVC --> REPO --> CLIENT
    CLIENT -->|"HTTPS + Server PAT"| AT

    AT --> VIEW --> ZAP --> GMAIL
```

---

## 2. Layered Design

### 2.1 Presentation Layer (`src/app/` & `src/components/`)
* **Public Routes (`/`, `/request`, `/track`):** Accessible without login. Forms use React Hook Form paired with Zod resolvers for instant client-side feedback.
* **UX & Accessibility:** Enforces WCAG AAA **7:1 contrast** ratios and explicit `color-scheme: light` styling across native `<select>` dropdowns so OS dark themes never obscure form controls. Submitting `/request` provides one-click **Copy Request ID** and a **Track Request** link (`/track?ref=FD-...`) that auto-populates and executes the tracking query.
* **Admin Console (`/dashboard`):** Client-side operations dashboard displaying KPI cards, priority distribution bars, search/status filtering, pagination (`pageSize: 10`), inline status/priority selects, timestamped internal notes, and status audit history.

### 2.2 Route Protection & Authentication (`src/proxy.ts`, `src/lib/auth/auth.ts`)
* **Auth.js v5 + GitHub OAuth:** Administrators sign in via GitHub OAuth.
* **Allowlist Enforcement:** The `signIn` callback validates the authenticated GitHub email against `ADMIN_EMAIL_ALLOWLIST`. Unauthorized accounts receive an immediate `Access Denied` rejection.
* **Dual-Layer Defense:** `src/proxy.ts` redirects unauthenticated `/dashboard` requests to `/api/auth/signin`, while GraphQL resolvers independently re-verify `ctx.isAdmin` on every protected query and mutation so direct API calls cannot bypass route guards.

### 2.3 GraphQL API Layer (`src/app/api/graphql/route.ts`, `src/lib/graphql/`)
* **GraphQL Yoga:** Serves `POST /api/graphql` with typed schema definitions (`schema.ts`) and per-request context (`context.ts`) containing `adminEmail`, `isAdmin`, and `clientIp`.
* **Safe Error Mapping:** Upstream Airtable errors (`AirtableApiError`) are translated into safe `SERVICE_UNAVAILABLE` GraphQL errors without leaking PATs, base IDs, or stack traces.

### 2.4 Service Layer (`src/services/request.service.ts`)
* Centralizes business rules independent of HTTP or GraphQL transport:
  * **Validation & Sanitization:** Applies Zod schemas (`.trim()` before `.min()`), normalizes emails to lowercase, strips HTML tags and null control characters, and rejects populated honeypot (`website`) fields.
  * **Public Reference Generation:** Generates collision-resistant IDs (`FD-YYYYMMDD-XXXXXX`) so internal Airtable record IDs (`rec...`) are never exposed publicly.
  * **PII Projection:** `getPublicRequest()` strips `email`, `fullName`, `company`, `description`, and `internalNotes`, returning only safe tracking metadata.
  * **Audit History:** `updateStatus()` appends `{ status, changedAt, changedBy, note }` entries to the `Status History` JSON array.

### 2.5 Repository & Airtable Adapter (`src/lib/airtable/`)
* **`mapper.ts`:** Bidirectional translation between Airtable field names (e.g., `"Request ID"`, `"Status History"`) and camelCase TypeScript interfaces (`ServiceRequest`), with resilient JSON parsing fallbacks.
* **`repository.ts`:** Encapsulates Airtable queries and escapes single quotes in `filterByFormula` expressions to prevent formula injection.
* **`client.ts`:** Production-hardened REST client implementing:
  * **60-Second Read Cache (`readCache`):** Serves repeated dashboard reads in `< 50 ms` without hitting Airtable.
  * **In-Flight Request Deduplication (`inFlightRequests`):** Coalesces concurrent identical reads (such as `dashboardSummary` + `requests` or React Strict Mode double-mounts) into a single upstream HTTP call.
  * **Cache Invalidation:** Automatically clears `readCache` on `createRecord` and `updateRecord` so mutations reflect immediately.
  * **Exponential Backoff:** Retries HTTP `429` (rate limit) and `5xx` responses up to 3 times.

---

## 3. Data Flow Sequences

### 3.1 Public Request Submission & Async Notification
1. Customer completes `/request` and submits `submitRequest` to `/api/graphql`.
2. Resolver enforces per-IP rate limiting; `RequestService` validates via Zod, checks the honeypot, and generates `FD-YYYYMMDD-XXXXXX`.
3. `RequestRepository` persists the row to Airtable with `Status = NEW` and invalidates the read cache.
4. UI displays the reference ID immediately. It never claims the email alert has already been sent.
5. Airtable automatically includes the row in the **`New Requests`** view (`Status is NEW`).
6. Zapier polls `New Requests` on its 15-minute Free-tier schedule and executes a single **Gmail: Send Email** action to notify operations.

### 3.2 Admin Triage Flow
1. Admin visits `/dashboard`; `src/proxy.ts` verifies the Auth.js session.
2. Dashboard executes `DashboardData` (`dashboardSummary` + `requests`). In-flight deduplication ensures only **1** Airtable `GET` call is issued.
3. Admin updates status, priority, or appends an internal note. The mutation invalidates `readCache`, persists the update to Airtable, and refreshes the UI.

---

## 4. Security Architecture

| Threat Vector | Mitigation |
|---|---|
| **Credential Exposure** | Airtable PAT, Base ID, and OAuth secrets live strictly in server-side env vars (`src/config/env.ts`). |
| **Unauthorized Admin Access** | GitHub OAuth + `ADMIN_EMAIL_ALLOWLIST` enforced at sign-in, `src/proxy.ts`, and every admin GraphQL resolver. |
| **PII Leakage on `/track`** | `requestByPublicId` projects only `requestId`, `status`, `serviceCategory`, `createdAt`, and `updatedAt`. |
| **Spam & Abuse** | Hidden honeypot field (`website`) + per-IP sliding-window rate limiting on public GraphQL operations. |
| **Injection & XSS** | Zod strict schemas, HTML/control-character sanitization, and single-quote escaping in Airtable formulas. |

---

## 5. Free-Tier Engineering Trade-Offs

| Constraint | Free-Tier Limit | Architectural Decision |
|---|---|---|
| **Airtable Record Cap** | 1,000 records / base | Single-table design (`SERVICE REQUESTS`); status history is stored as a JSON array inside `Status History` rather than a separate child table. |
| **Airtable API Quota** | 1,000 calls / month | 60s in-memory read cache + in-flight promise deduplication cuts initial dashboard loads from 4 Airtable calls down to 1. |
| **Zapier Step Limit** | 2-step Zaps only | Strictly 1 Trigger (`Airtable: New Record in View`) + 1 Action (`Gmail: Send Email`). No write-back step to Airtable. |
| **Zapier Task & Polling** | 100 tasks / month, 15-min poll | Decoupled async notification design; Zap execution history lives in Zapier's dashboard rather than blocking FlowDesk submissions. |

---

## 6. Testing Strategy

* **Unit Tests (Vitest):** `tests/unit/` covers Zod validation & sanitization, Airtable mapper edge cases (including malformed JSON), mocked `RequestRepository` formula escaping, and `RequestService` business logic.
* **Integration Tests (Vitest):** `tests/integration/graphql-resolvers.test.ts` verifies resolver authorization (`UNAUTHORIZED`), public PII boundaries, and `AirtableApiError` -> `SERVICE_UNAVAILABLE` mapping with mocked services.
* **End-to-End Tests (Playwright):** `tests/e2e/flowdesk.spec.ts` intercepts `/api/graphql` to test `/request`, `/track`, unauthenticated `/dashboard` redirects, and authenticated admin triage without consuming Airtable quota.