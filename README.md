# FlowDesk

[![FlowDesk CI](https://github.com/vincentz89/flowdesk/actions/workflows/ci.yml/badge.svg)](https://github.com/vincentz89/flowdesk/actions/workflows/ci.yml)
[![Deployed on Vercel](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel&logoColor=white)](https://YOUR-VERCEL-DOMAIN.vercel.app)

**From customer requests to automated business operations.**

FlowDesk is a full-stack service request management and workflow automation platform built with **Next.js (App Router)**, **GraphQL Yoga**, **Airtable**, **Auth.js (GitHub OAuth)**, and **Zapier + Gmail**.

Because Airtable exposes a REST API rather than a native GraphQL API, FlowDesk implements a dedicated server-side GraphQL layer, service layer, and resilient repository adapter that translates typed GraphQL operations into cached, retry-safe Airtable API calls—while keeping all credentials off the browser and operating within the **Airtable Free** and **Zapier Free** plans.

---

## Live Demo

* **Production App:** [https://YOUR-VERCEL-DOMAIN.vercel.app](https://YOUR-VERCEL-DOMAIN.vercel.app)
* **Interactive Admin Demo (No Login Required):** [https://YOUR-VERCEL-DOMAIN.vercel.app/demo](https://YOUR-VERCEL-DOMAIN.vercel.app/demo)

| Route | Access | What to Try |
|---|---|---|
| [`/demo`](https://YOUR-VERCEL-DOMAIN.vercel.app/demo) | Public (Simulated State) | **Start here for the admin experience** — explore live KPIs, priority bars, search, status filters, pagination, inline status/priority edits, timestamped notes, and **Reset Demo Data** with 12 realistic records and zero Airtable calls |
| [`/request`](https://YOUR-VERCEL-DOMAIN.vercel.app/request) | Public | Submit a live service request to Airtable, copy the generated `FD-...` reference ID, and jump directly into `/track` |
| [`/track`](https://YOUR-VERCEL-DOMAIN.vercel.app/track?ref=FD-20261215-3C9D4A) | Public (PII-Safe) | Opens pre-populated with seeded Airtable ID `FD-20261215-3C9D4A` (`IN_PROGRESS`) — also try `FD-20261212-6C1A9E` (`RESOLVED`) |
| [`/dashboard`](https://YOUR-VERCEL-DOMAIN.vercel.app/dashboard) | Admin Allowlist | Production operations console protected by Auth.js GitHub OAuth + `ADMIN_EMAIL_ALLOWLIST` |
| [`/`](https://YOUR-VERCEL-DOMAIN.vercel.app) | Public | Landing page and end-to-end workflow overview |

---

## Documentation

* [**System Architecture & Engineering Decisions**](docs/ARCHITECTURE.md) — Layered design, Airtable quota mitigation, caching/deduplication, and Zapier Free trade-offs
* [**GraphQL API Reference**](docs/API_DOCUMENTATION.md) — Complete schema, authorization rules, error codes, and example queries/mutations

---

## Core Features

* **Public Service Request Intake (`/request`)** — Client- and server-side Zod validation, HTML/control-character sanitization, email normalization, honeypot spam protection, IP rate limiting, and unique public reference generation (`FD-YYYYMMDD-XXXXXX`).
* **PII-Safe Public Request Tracking (`/track`)** — Customers check live request progress using their reference ID without exposing Airtable record IDs, email addresses, or internal admin notes.
* **Protected Admin Operations Dashboard (`/dashboard`)** — Protected by Auth.js v5 (GitHub OAuth + administrator email allowlist) with real-time KPI summaries, search, status filtering, pagination, inline status/priority updates, timestamped internal notes, and JSON-backed status audit history.
* **Custom GraphQL API (`/api/graphql`)** — GraphQL Yoga endpoint with strict TypeScript types, layered service/repository separation, resolver-level authorization checks, and safe error mapping.
* **Resilient Airtable Integration** — Server-side PAT authentication, automatic pagination, exponential backoff retries on HTTP `429` and `5xx` responses, 60-second read caching, and in-flight request deduplication to preserve Airtable Free API quotas.
* **Event-Driven Zapier + Gmail Automation** — Decoupled two-step workflow triggered by Airtable's `New Requests` view that emails operational alerts to administrators without blocking customer submissions.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js (App Router), React, TypeScript (Strict), Tailwind CSS, React Hook Form, Zod |
| **Backend & API** | Node.js, GraphQL Yoga, GraphQL, Service Layer + Repository Pattern |
| **Database** | Airtable (Free Plan) via custom server-side REST adapter |
| **Authentication** | Auth.js v5 (`next-auth`), GitHub OAuth, Admin Email Allowlist |
| **Automation** | Zapier Free (Airtable `New Record in View` -> Gmail `Send Email`) |
| **Testing** | Vitest (unit & resolver integration with mocked Airtable), Playwright (E2E) |
| **Deployment** | Vercel-compatible Next.js build |

---

## System Architecture

```mermaid
flowchart TD
    subgraph Client["Client Layer (Browser)"]
        LP["Landing Page (/)"]
        REQ["Public Intake Form (/request)"]
        TRK["Public Tracker (/track)"]
        DASH["Admin Dashboard (/dashboard)"]
    end

    subgraph NextApp["Next.js Application Server"]
        MW["Auth Guard (Middleware / Proxy)<br/>GitHub OAuth + Email Allowlist"]
        GQL["GraphQL Yoga API (/api/graphql)"]
        RES["GraphQL Resolvers<br/>Auth + Rate Limit + Error Mapping"]
        SVC["Service Layer (RequestService)<br/>Zod Validation + Audit History"]
        REPO["Repository + Mapper<br/>RequestRepository"]
        ATCLIENT["Airtable HTTP Client<br/>Retry/Backoff + 60s Cache + Deduplication"]
    end

    subgraph External["External SaaS Operations"]
        AT[("Airtable Base<br/>FLOWDESK - Operations Database<br/>Table: SERVICE REQUESTS")]
        VIEW["Airtable View:<br/>New Requests (Status = NEW)"]
        ZAP["Zapier Free<br/>15-min Polling Trigger"]
        GMAIL["Gmail Action<br/>Send Operational Alert"]
        ADMIN["Operations Inbox"]
    end

    LP --> REQ
    LP --> TRK
    REQ -->|"POST submitRequest"| GQL
    TRK -->|"POST requestByPublicId"| GQL
    DASH --> MW -->|"Authorized Admin"| GQL

    GQL --> RES --> SVC --> REPO --> ATCLIENT
    ATCLIENT -->|"HTTPS + Server PAT"| AT

    AT --> VIEW --> ZAP --> GMAIL --> ADMIN
```

### Actual Data Flow

1. **Submission:** A customer submits `/request`. Next.js validates the form with Zod, sends `submitRequest` to `/api/graphql`, enforces rate limits and honeypot checks, generates a `FD-YYYYMMDD-XXXXXX` reference ID, and writes the record to Airtable with `Status = NEW` and an initial JSON `Status History` entry.
2. **Confirmation:** The UI confirms the request was persisted and displays the reference ID. Because Zapier polls asynchronously on the Free plan, the app never falsely claims the notification email has already been delivered.
3. **Notification:** The new record automatically enters Airtable's `New Requests` view. On its next polling cycle, Zapier triggers a single Gmail `Send Email` action to notify the operations inbox.
4. **Triage & Tracking:** An allowlisted admin signs in with GitHub to review, filter, update status/priority, or append internal notes in `/dashboard` (invalidating the read cache on writes). Customers check live status anytime via `/track`.

---

## GraphQL API Overview

Endpoint: `POST /api/graphql`

### Operations

| Operation | Type | Auth Required | Purpose |
|---|---|---|---|
| `submitRequest` | Mutation | Public (Rate-limited) | Validate, sanitize, and create a new service request in Airtable |
| `requestByPublicId` | Query | Public (Rate-limited) | Return PII-safe status view for a `FD-YYYYMMDD-XXXXXX` reference |
| `requests` | Query | Admin Allowlist | Search, filter by status/priority, and paginate all requests |
| `requestById` | Query | Admin Allowlist | Fetch full request record, notes, and status history |
| `dashboardSummary` | Query | Admin Allowlist | Aggregate status counts, priority breakdown, and recent items |
| `updateRequestStatus` | Mutation | Admin Allowlist | Transition status and append an entry to `Status History` JSON |
| `updateRequestPriority` | Mutation | Admin Allowlist | Update request priority (`LOW`, `NORMAL`, `HIGH`, `URGENT`) |
| `addInternalNote` | Mutation | Admin Allowlist | Append a timestamped, admin-attributed internal note |

### Example Operations

```graphql
mutation SubmitRequest {
  submitRequest(
    input: {
      fullName: "Jane Doe"
      email: "jane@example.com"
      company: "Acme Corp"
      serviceCategory: "API Integration"
      subject: "Connect ERP Sync"
      description: "Need an automated Airtable and GraphQL workflow."
      priority: HIGH
    }
  ) {
    success
    requestId
    message
  }
}
```

```graphql
query TrackRequest {
  requestByPublicId(requestId: "FD-20261215-A1B2C3") {
    requestId
    status
    serviceCategory
    createdAt
    updatedAt
  }
}
```

```graphql
query AdminRequests {
  requests(filter: { status: NEW, page: 1, pageSize: 10 }) {
    total
    totalPages
    items {
      requestId
      fullName
      email
      serviceCategory
      priority
      status
      createdAt
    }
  }
}
```

---

## Airtable Integration Setup

Create an Airtable base named **`FLOWDESK - Operations Database`** with one primary table named **`SERVICE REQUESTS`**.

### Table Schema (14 Fields)

| Field Name | Airtable Type | Configuration / Options |
|---|---|---|
| `Request ID` | Single line text | Primary field (generated `FD-YYYYMMDD-XXXXXX`) |
| `Full Name` | Single line text | Default |
| `Email` | Email | Default |
| `Company` | Single line text | Default |
| `Service Category` | Single select | `Web Development`, `API Integration`, `Workflow Automation`, `Technical Support`, `Cloud & Infrastructure`, `Consulting` |
| `Subject` | Single line text | Default |
| `Description` | Long text | Plain text (rich text off) |
| `Priority` | Single select | `LOW`, `NORMAL`, `HIGH`, `URGENT` |
| `Status` | Single select | `NEW`, `IN_REVIEW`, `IN_PROGRESS`, `RESOLVED`, `CLOSED` |
| `Source` | Single line text | Default (`FlowDesk Web Portal`) |
| `Created At` | Date | Include time (24h) + Same time zone (GMT) |
| `Updated At` | Date | Include time (24h) + Same time zone (GMT) |
| `Status History` | Long text | Plain text storing JSON array of status transitions |
| `Internal Notes` | Long text | Plain text storing timestamped admin notes |

### Required Views

| View Name | Filter | Sort |
|---|---|---|
| `All Requests` | None | `Created At` (Descending) |
| `New Requests` | `Status` is `NEW` | `Created At` (Descending) |
| `In Progress` | `Status` is `IN_PROGRESS` | `Created At` (Descending) |
| `High Priority` | `Priority` is any of `HIGH`, `URGENT` | `Created At` (Descending) |
| `Resolved Requests` | `Status` is any of `RESOLVED`, `CLOSED` | `Updated At` (Descending) |
| `Recently Submitted` | None | `Created At` (Descending) |

Create a Personal Access Token at [airtable.com/create/tokens](https://airtable.com/create/tokens) scoped to `data.records:read` and `data.records:write` for this base only.

---

## Zapier + Gmail Automation Setup

Configure a single 2-step Zap named **`FLOWDESK - New Request Notification`**:

1. **Trigger:** `Airtable` -> `New Record in View`
   * **Base:** `FLOWDESK - Operations Database`
   * **Table:** `SERVICE REQUESTS`
   * **View:** `New Requests`
2. **Action:** `Gmail` -> `Send Email`
   * **To:** Configured administrator email address
   * **Subject:** `New FlowDesk Service Request - [Request ID]`
   * **Body:** Map `Request ID`, `Priority`, `Service Category`, `Full Name`, `Email`, `Company`, `Subject`, `Description`, and your deployed `/dashboard` URL.
3. **Publish & Verify:** Seed a test record in `New Requests`, run **Test step**, confirm delivery in **Zap History**, and click **Publish** so the Zap is live for newly submitted requests.

---

## Known Free-Tier Limitations & Engineering Trade-offs

| Service | Free-Tier Allowance | Architectural Mitigation in FlowDesk |
|---|---|---|
| **Airtable Records** | 1,000 records / base | Single-table schema; status audit history is stored as JSON inside `Status History` rather than spawning separate child records |
| **Airtable API Quota** | 1,000 calls / workspace / month | 60-second in-memory read cache, concurrent in-flight request deduplication, cache invalidation on writes, and exponential backoff on `429` responses |
| **Zapier Tasks** | 100 tasks / month | Single 1-action notification Zap (1 task per new request, zero write-back loops) |
| **Zapier Steps** | 2-step Classic Zaps only | Strictly 1 trigger (`Airtable`) + 1 action (`Gmail`); no webhooks, filters, or paid connectors |
| **Zapier Polling** | 15-minute polling interval | Decoupled design: Airtable persists requests immediately; confirmation UI never claims the alert email was sent synchronously |

---

## Screenshots

> Replace the placeholder paths below with captured PNGs in `docs/screenshots/` before publishing your portfolio.

| Public Intake (`/request`) | Public Tracking (`/track`) |
|---|---|
| ![Public Request Form](docs/screenshots/request-form.png) | ![Public Request Tracking](docs/screenshots/track-status.png) |

| Admin Dashboard (`/dashboard`) | Zapier Run History |
|---|---|
| ![Admin Dashboard](docs/screenshots/admin-dashboard.png) | ![Zapier History](docs/screenshots/zapier-history.png) |

---

## Local Installation

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/vincentz89/flowdesk.git
cd flowdesk
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your Airtable, GitHub OAuth, and Auth.js credentials:

```bash
cp .env.example .env.local
```

Generate a secure `AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Configure a local GitHub OAuth App at [github.com/settings/developers](https://github.com/settings/developers):
* **Homepage URL:** `http://localhost:3000`
* **Authorization callback URL:** `http://localhost:3000/api/auth/callback/github`

### 3. Run Locally

```bash
npm run dev
```

Open `http://localhost:3000` (landing), `http://localhost:3000/request` (intake), `http://localhost:3000/track` (status lookup), `http://localhost:3000/dashboard` (admin), and `http://localhost:3000/api/graphql` (GraphQL Yoga).

---

## Testing & Verification

Unit and integration tests mock Airtable completely so automated runs never consume Airtable API quota.

```bash
# Type check
npx tsc --noEmit

# Unit & GraphQL resolver integration tests (Vitest)
npm run test

# End-to-end tests (Playwright)
npm run test:e2e

# Production build check
npm run build
```

---

## Deployment (Vercel)

1. Push the repository to GitHub (verify `.env.local`, `.env`, and `playwright/.auth/` are listed in `.gitignore`).
2. Create a separate production **GitHub OAuth App** with:
   * **Homepage URL:** `https://<your-project>.vercel.app`
   * **Authorization callback URL:** `https://<your-project>.vercel.app/api/auth/callback/github`
3. Import the GitHub repository into **Vercel** and configure all environment variables from `.env.example` under **Project Settings -> Environment Variables**, setting `NEXT_PUBLIC_APP_URL` and the production GitHub OAuth credentials.
4. Deploy and update the dashboard URL inside your Zapier Gmail action body from `http://localhost:3000/dashboard` to `https://<your-project>.vercel.app/dashboard`.

---

## Project Structure

```text
flowdesk/
├── src/
│   ├── app/
│   │   ├── page.tsx                      # Public SaaS landing page
│   │   ├── request/page.tsx              # Customer intake form
│   │   ├── track/page.tsx                # PII-safe request tracking
│   │   ├── dashboard/page.tsx            # Protected admin operations console
│   │   └── api/
│   │       ├── auth/[...nextauth]/route.ts
│   │       └── graphql/route.ts          # GraphQL Yoga endpoint
│   ├── config/env.ts                     # Validated server environment loader
│   ├── lib/
│   │   ├── airtable/                     # Client (retry/cache/dedup), mapper, repository
│   │   ├── auth/auth.ts                  # Auth.js v5 + GitHub OAuth + email allowlist
│   │   ├── graphql/                      # Schema, context, resolvers, browser client
│   │   ├── utils/rate-limit.ts           # Rate limiter + public ID generator
│   │   └── validation/request.schema.ts  # Zod schemas & text sanitization
│   ├── services/request.service.ts       # Business rules & dashboard aggregation
│   ├── types/request.ts                  # Shared TypeScript interfaces
│   └── middleware.ts                     # Dashboard route protection (or src/proxy.ts)
├── tests/
│   ├── setup.ts
│   ├── unit/                             # Validation, mapper, repository, service tests
│   ├── integration/                      # GraphQL resolver & auth error tests
│   └── e2e/                              # Playwright customer & admin flows
├── vitest.config.mts
├── playwright.config.ts
├── .env.example
└── README.md
```