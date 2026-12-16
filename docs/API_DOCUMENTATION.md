# FlowDesk — GraphQL API Documentation

## 1. Endpoint & Transport

* **Endpoint:** `POST /api/graphql`
* **Content-Type:** `application/json`
* **Engine:** GraphQL Yoga (Next.js App Router Route Handler)

All operations are served through a single typed GraphQL endpoint. Direct client-to-Airtable requests are never made.

---

## 2. Authentication & Rate Limiting

### Access Levels
* **Public Operations (`submitRequest`, `requestByPublicId`):** No authentication required. Protected by per-IP rate limiting and strict Zod input validation.
* **Admin Operations (`requests`, `requestById`, `dashboardSummary`, `updateRequestStatus`, `updateRequestPriority`, `addInternalNote`):** Require an active Auth.js session cookie whose GitHub email is present in `ADMIN_EMAIL_ALLOWLIST`. Unauthenticated or non-allowlisted requests return `extensions.code: "UNAUTHORIZED"`.

---

## 3. GraphQL Schema Types

### Enums

```graphql
enum RequestStatus {
  NEW
  IN_REVIEW
  IN_PROGRESS
  RESOLVED
  CLOSED
}

enum RequestPriority {
  LOW
  NORMAL
  HIGH
  URGENT
}
```

### Object Types

```graphql
type StatusHistoryEntry {
  status: RequestStatus!
  changedAt: String!
  changedBy: String!
  note: String
}

type ServiceRequest {
  id: ID!
  requestId: String!
  fullName: String!
  email: String!
  company: String!
  serviceCategory: String!
  subject: String!
  description: String!
  priority: RequestPriority!
  status: RequestStatus!
  source: String!
  createdAt: String!
  updatedAt: String!
  statusHistory: [StatusHistoryEntry!]!
  internalNotes: String!
}

type PublicRequestView {
  requestId: String!
  status: RequestStatus!
  serviceCategory: String!
  createdAt: String!
  updatedAt: String!
}

type SubmitRequestPayload {
  success: Boolean!
  requestId: String!
  message: String!
}

type PaginatedRequests {
  items: [ServiceRequest!]!
  total: Int!
  page: Int!
  pageSize: Int!
  totalPages: Int!
}

type PriorityBreakdown {
  low: Int!
  normal: Int!
  high: Int!
  urgent: Int!
}

type DashboardSummary {
  total: Int!
  newCount: Int!
  inReviewCount: Int!
  inProgressCount: Int!
  resolvedCount: Int!
  closedCount: Int!
  byPriority: PriorityBreakdown!
  recentRequests: [ServiceRequest!]!
}
```

### Input Types

```graphql
input SubmitRequestInput {
  fullName: String!
  email: String!
  company: String
  serviceCategory: String!
  subject: String!
  description: String!
  priority: RequestPriority = NORMAL
  additionalInfo: String
  website: String # Honeypot field — must remain empty
}

input RequestsFilterInput {
  search: String
  status: RequestStatus
  priority: RequestPriority
  serviceCategory: String
  page: Int = 1
  pageSize: Int = 10
}
```

**Allowed `serviceCategory` values:**
`Web Development`, `API Integration`, `Workflow Automation`, `Technical Support`, `Cloud & Infrastructure`, `Consulting`

---

## 4. Public Operations

### 4.1 `submitRequest` (Mutation)
Validates, sanitizes, and persists a new service request in Airtable with `status: NEW`.

**Request:**
```graphql
mutation SubmitRequest($input: SubmitRequestInput!) {
  submitRequest(input: $input) {
    success
    requestId
    message
  }
}
```

**Variables:**
```json
{
  "input": {
    "fullName": "Elena Rostova",
    "email": "elena.rostova@meridianlogistics.io",
    "company": "Meridian Logistics",
    "serviceCategory": "API Integration",
    "subject": "Bidirectional ERP inventory sync",
    "description": "Need a fault-tolerant sync pipeline pushing warehouse stock updates every 5 minutes.",
    "priority": "URGENT",
    "additionalInfo": "Staging credentials available upon kickoff."
  }
}
```

**Response:**
```json
{
  "data": {
    "submitRequest": {
      "success": true,
      "requestId": "FD-20261216-8F4A2C",
      "message": "Request saved successfully. Use your reference ID to track processing status."
    }
  }
}
```

---

### 4.2 `requestByPublicId` (Query)
Returns a PII-safe status projection for a public reference ID (`FD-YYYYMMDD-XXXXXX`). Returns `null` if no matching record exists.

**Request:**
```graphql
query TrackRequest($requestId: String!) {
  requestByPublicId(requestId: $requestId) {
    requestId
    status
    serviceCategory
    createdAt
    updatedAt
  }
}
```

**Variables:**
```json
{
  "requestId": "FD-20261216-8F4A2C"
}
```

**Response:**
```json
{
  "data": {
    "requestByPublicId": {
      "requestId": "FD-20261216-8F4A2C",
      "status": "NEW",
      "serviceCategory": "API Integration",
      "createdAt": "2026-12-16T01:15:00.000Z",
      "updatedAt": "2026-12-16T01:15:00.000Z"
    }
  }
}
```

---

## 5. Admin Operations (Protected)

All operations in this section require an authenticated, allowlisted GitHub admin session.

### 5.1 `requests` (Query)
Lists service requests with optional text search (`requestId`, `fullName`, `email`, `company`, `subject`), status/priority/category filters, and pagination.

```graphql
query ListRequests($filter: RequestsFilterInput) {
  requests(filter: $filter) {
    total
    page
    pageSize
    totalPages
    items {
      requestId
      fullName
      email
      company
      serviceCategory
      subject
      priority
      status
      createdAt
      updatedAt
    }
  }
}
```

### 5.2 `requestById` (Query)
Fetches the complete `ServiceRequest` record—including `description`, `internalNotes`, and `statusHistory`—for a given `requestId`.

```graphql
query GetRequestDetail($requestId: String!) {
  requestById(requestId: $requestId) {
    requestId
    fullName
    email
    subject
    description
    priority
    status
    internalNotes
    statusHistory {
      status
      changedAt
      changedBy
      note
    }
  }
}
```

### 5.3 `dashboardSummary` (Query)
Returns aggregate status counters, priority breakdown, and recent requests for the `/dashboard` overview.

```graphql
query GetDashboardSummary {
  dashboardSummary {
    total
    newCount
    inReviewCount
    inProgressCount
    resolvedCount
    closedCount
    byPriority {
      low
      normal
      high
      urgent
    }
  }
}
```

### 5.4 `updateRequestStatus` (Mutation)
Updates a request's `status`, refreshes `updatedAt`, appends a new entry to `statusHistory` attributed to the signed-in admin email, and invalidates the Airtable read cache.

```graphql
mutation UpdateStatus($requestId: String!, $status: RequestStatus!, $note: String) {
  updateRequestStatus(requestId: $requestId, status: $status, note: $note) {
    requestId
    status
    updatedAt
    statusHistory {
      status
      changedAt
      changedBy
      note
    }
  }
}
```

### 5.5 `updateRequestPriority` (Mutation)
Updates a request's `priority` (`LOW`, `NORMAL`, `HIGH`, `URGENT`) and invalidates the read cache.

```graphql
mutation UpdatePriority($requestId: String!, $priority: RequestPriority!) {
  updateRequestPriority(requestId: $requestId, priority: $priority) {
    requestId
    priority
    updatedAt
  }
}
```

### 5.6 `addInternalNote` (Mutation)
Appends a timestamped, admin-attributed line (`[ISO_TIMESTAMP | admin@email] note`) to `internalNotes` without overwriting previous notes.

```graphql
mutation AddNote($requestId: String!, $note: String!) {
  addInternalNote(requestId: $requestId, note: $note) {
    requestId
    internalNotes
    updatedAt
  }
}
```

---

## 6. Error Codes

FlowDesk maps validation, authentication, rate-limit, and upstream Airtable failures into standardized GraphQL error extensions:

| `extensions.code` | HTTP / Cause | Client Guidance |
|---|---|---|
| `UNAUTHORIZED` | Missing session or email not in `ADMIN_EMAIL_ALLOWLIST` | Redirect user to `/api/auth/signin` |
| `BAD_USER_INPUT` | Zod validation failure or honeypot triggered | Display field validation feedback |
| `TOO_MANY_REQUESTS` | Public IP rate limit exceeded | Ask user to retry after cooldown window |
| `NOT_FOUND` | Target `requestId` does not exist in Airtable | Show "Request not found" state |
| `SERVICE_UNAVAILABLE` | Upstream Airtable `429` / `5xx` or network error after retries | Show safe retry message; never expose upstream details |