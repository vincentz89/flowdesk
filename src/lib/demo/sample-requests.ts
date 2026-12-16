import type { RequestPriority, RequestStatus } from "@/types/request";

export interface DemoStatusHistoryEntry {
  status: RequestStatus;
  changedAt: string;
  changedBy: string;
  note?: string;
}

export interface DemoRequest {
  requestId: string;
  fullName: string;
  email: string;
  company: string;
  serviceCategory: string;
  subject: string;
  description: string;
  priority: RequestPriority;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  internalNotes: string;
  statusHistory: DemoStatusHistoryEntry[];
}

const DEMO_ADMIN = "ops@flowdesk.dev";

const INITIAL_DEMO_REQUESTS: DemoRequest[] = [
  {
    requestId: "FD-20261216-8F4A2C",
    fullName: "Elena Rostova",
    email: "elena.rostova@meridianlogistics.io",
    company: "Meridian Logistics",
    serviceCategory: "API Integration",
    subject: "Bidirectional ERP inventory sync with Shopify Plus",
    description:
      "We need a fault-tolerant sync pipeline pushing warehouse stock updates from our ERP to Shopify Plus every 5 minutes with rate-limit backoff and dead-letter logging.",
    priority: "URGENT",
    status: "NEW",
    createdAt: "2026-12-16T01:15:00.000Z",
    updatedAt: "2026-12-16T01:15:00.000Z",
    internalNotes: "",
    statusHistory: [
      {
        status: "NEW",
        changedAt: "2026-12-16T01:15:00.000Z",
        changedBy: "Customer Submission",
      },
    ],
  },
  {
    requestId: "FD-20261215-7B1E9D",
    fullName: "Marcus Vance",
    email: "m.vance@northstarhealth.org",
    company: "Northstar Health Systems",
    serviceCategory: "Workflow Automation",
    subject: "Automate vendor invoice extraction into accounting ledger",
    description:
      "Looking to parse incoming PDF invoices sent to our AP inbox, validate totals against PO numbers, and route exceptions to finance managers.",
    priority: "HIGH",
    status: "NEW",
    createdAt: "2026-12-15T16:40:00.000Z",
    updatedAt: "2026-12-15T16:40:00.000Z",
    internalNotes: "",
    statusHistory: [
      {
        status: "NEW",
        changedAt: "2026-12-15T16:40:00.000Z",
        changedBy: "Customer Submission",
      },
    ],
  },
  {
    requestId: "FD-20261215-3C9D4A",
    fullName: "Priya Nair",
    email: "priya@kestrelfintech.com",
    company: "Kestrel FinTech",
    serviceCategory: "Cloud & Infrastructure",
    subject: "Production webhook latency spike on eu-central workers",
    description:
      "P95 processing latency jumped from 180ms to 2.4s after our latest queue worker deployment. Need root-cause profiling and Redis connection pool tuning.",
    priority: "URGENT",
    status: "IN_PROGRESS",
    createdAt: "2026-12-15T09:10:00.000Z",
    updatedAt: "2026-12-15T14:25:00.000Z",
    internalNotes: `[2026-12-15T10:12:00.000Z | ${DEMO_ADMIN}] Confirmed spike correlates with v2.14.0 release.\n[2026-12-15T14:30:00.000Z | ${DEMO_ADMIN}] Staging load test reduced P95 back to 210ms. Awaiting client maintenance window.`,
    statusHistory: [
      {
        status: "NEW",
        changedAt: "2026-12-15T09:10:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_REVIEW",
        changedAt: "2026-12-15T10:05:00.000Z",
        changedBy: DEMO_ADMIN,
        note: "Pulled CloudWatch metrics and worker logs.",
      },
      {
        status: "IN_PROGRESS",
        changedAt: "2026-12-15T14:25:00.000Z",
        changedBy: DEMO_ADMIN,
        note: "Identified unbounded Redis connections; testing pooled config in staging.",
      },
    ],
  },
  {
    requestId: "FD-20261214-5A2F8B",
    fullName: "Daniel Reyes",
    email: "dreyes@harborfreightlabs.com",
    company: "Harbor Labs",
    serviceCategory: "Web Development",
    subject: "Customer onboarding portal with role-based permissions",
    description:
      "Build a Next.js self-service onboarding portal allowing partner accounts to upload compliance documents and track verification status.",
    priority: "HIGH",
    status: "IN_PROGRESS",
    createdAt: "2026-12-14T13:20:00.000Z",
    updatedAt: "2026-12-15T11:00:00.000Z",
    internalNotes: `[2026-12-15T11:05:00.000Z | ${DEMO_ADMIN}] Milestone 1 wireframes signed off by client PM.`,
    statusHistory: [
      {
        status: "NEW",
        changedAt: "2026-12-14T13:20:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_REVIEW",
        changedAt: "2026-12-14T15:00:00.000Z",
        changedBy: DEMO_ADMIN,
      },
      {
        status: "IN_PROGRESS",
        changedAt: "2026-12-15T11:00:00.000Z",
        changedBy: DEMO_ADMIN,
        note: "Auth schema and S3 pre-signed upload routes approved.",
      },
    ],
  },
  {
    requestId: "FD-20261214-9E6C1F",
    fullName: "Hannah Lindqvist",
    email: "hannah@nordicretail.se",
    company: "Nordic Retail Group",
    serviceCategory: "API Integration",
    subject: "Migrate legacy REST product catalog to GraphQL gateway",
    description:
      "Consolidate 3 internal catalog endpoints behind a typed GraphQL layer with 60-second read caching for our storefront team.",
    priority: "HIGH",
    status: "IN_REVIEW",
    createdAt: "2026-12-14T08:45:00.000Z",
    updatedAt: "2026-12-14T17:10:00.000Z",
    internalNotes: `[2026-12-14T17:15:00.000Z | ${DEMO_ADMIN}] Requested sandbox API keys from Nordic engineering team.`,
    statusHistory: [
      {
        status: "NEW",
        changedAt: "2026-12-14T08:45:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_REVIEW",
        changedAt: "2026-12-14T17:10:00.000Z",
        changedBy: DEMO_ADMIN,
        note: "Reviewing OpenAPI specs for all 3 upstream services.",
      },
    ],
  },
  {
    requestId: "FD-20261213-4D8B2E",
    fullName: "Carlos Mendoza",
    email: "cmendoza@solarisenergy.co",
    company: "Solaris Field Ops",
    serviceCategory: "Workflow Automation",
    subject: "Automated Slack & email escalation for overdue field tickets",
    description:
      "Trigger escalation alerts when high-priority installation tickets remain unassigned for more than 2 hours during business hours.",
    priority: "NORMAL",
    status: "IN_PROGRESS",
    createdAt: "2026-12-13T14:30:00.000Z",
    updatedAt: "2026-12-14T10:15:00.000Z",
    internalNotes: `[2026-12-14T10:20:00.000Z | ${DEMO_ADMIN}] Configured SLA view filter and notification payload template.`,
    statusHistory: [
      {
        status: "NEW",
        changedAt: "2026-12-13T14:30:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_PROGRESS",
        changedAt: "2026-12-14T10:15:00.000Z",
        changedBy: DEMO_ADMIN,
      },
    ],
  },
  {
    requestId: "FD-20261213-2A7F5C",
    fullName: "Rachel Kim",
    email: "rkim@atelierstudio.design",
    company: "Atelier Digital",
    serviceCategory: "Technical Support",
    subject: "OAuth callback returning Access Denied for new team admin",
    description:
      "Added a second operations manager to our GitHub org, but they receive an Access Denied screen on /dashboard login.",
    priority: "NORMAL",
    status: "IN_REVIEW",
    createdAt: "2026-12-13T07:50:00.000Z",
    updatedAt: "2026-12-13T11:20:00.000Z",
    internalNotes: `[2026-12-13T11:25:00.000Z | ${DEMO_ADMIN}] User has GitHub privacy email enabled; requested exact email address.`,
    statusHistory: [
      {
        status: "NEW",
        changedAt: "2026-12-13T07:50:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_REVIEW",
        changedAt: "2026-12-13T11:20:00.000Z",
        changedBy: DEMO_ADMIN,
        note: "Checking primary GitHub email vs ADMIN_EMAIL_ALLOWLIST.",
      },
    ],
  },
  {
    requestId: "FD-20261212-6C1A9E",
    fullName: "David Okafor",
    email: "d.okafor@veritasfreight.com",
    company: "Veritas Freight",
    serviceCategory: "Consulting",
    subject: "Architecture review for multi-tenant PostgreSQL migration",
    description:
      "Need an evaluation of row-level security vs schema-per-tenant isolation before migrating 40k client shipment records off legacy spreadsheets.",
    priority: "HIGH",
    status: "RESOLVED",
    createdAt: "2026-12-12T10:00:00.000Z",
    updatedAt: "2026-12-14T16:45:00.000Z",
    internalNotes: `[2026-12-14T16:50:00.000Z | ${DEMO_ADMIN}] Recommended shared schema + PostgreSQL RLS with composite tenant_id indexes.`,
    statusHistory: [
      {
        status: "NEW",
        changedAt: "2026-12-12T10:00:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_PROGRESS",
        changedAt: "2026-12-12T14:00:00.000Z",
        changedBy: DEMO_ADMIN,
      },
      {
        status: "RESOLVED",
        changedAt: "2026-12-14T16:45:00.000Z",
        changedBy: DEMO_ADMIN,
        note: "Delivered ADR document comparing RLS and pooler limits.",
      },
    ],
  },
  {
    requestId: "FD-20261211-1F3E7B",
    fullName: "Sofia Alvarez",
    email: "sofia@brightpath-ed.org",
    company: "BrightPath Education",
    serviceCategory: "Web Development",
    subject: "WCAG AAA contrast & keyboard navigation audit on public forms",
    description:
      "Public grant application forms fail contrast checks in Windows dark mode and need full keyboard accessibility compliance.",
    priority: "NORMAL",
    status: "RESOLVED",
    createdAt: "2026-12-11T11:30:00.000Z",
    updatedAt: "2026-12-13T15:00:00.000Z",
    internalNotes: `[2026-12-13T15:05:00.000Z | ${DEMO_ADMIN}] Verified with Lighthouse Accessibility score 100.`,
    statusHistory: [
      {
        status: "NEW",
        changedAt: "2026-12-11T11:30:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_PROGRESS",
        changedAt: "2026-12-12T09:00:00.000Z",
        changedBy: DEMO_ADMIN,
      },
      {
        status: "RESOLVED",
        changedAt: "2026-12-13T15:00:00.000Z",
        changedBy: DEMO_ADMIN,
        note: "Enforced 7:1 palette and explicit light color-scheme on native selects.",
      },
    ],
  },
  {
    requestId: "FD-20261211-8B4D2A",
    fullName: "Liam Chen",
    email: "lchen@apexmanufacturing.io",
    company: "Apex Manufacturing",
    serviceCategory: "API Integration",
    subject: "Add idempotency keys to inbound purchase order webhook",
    description:
      "Duplicate webhook retries from our supplier portal are creating duplicate PO drafts. Need request hashing and idempotency guards.",
    priority: "NORMAL",
    status: "RESOLVED",
    createdAt: "2026-12-11T06:20:00.000Z",
    updatedAt: "2026-12-12T18:10:00.000Z",
    internalNotes: `[2026-12-12T18:12:00.000Z | ${DEMO_ADMIN}] Client confirmed duplicate PO issue is fully resolved.`,
    statusHistory: [
      {
        status: "NEW",
        changedAt: "2026-12-11T06:20:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_PROGRESS",
        changedAt: "2026-12-11T12:00:00.000Z",
        changedBy: DEMO_ADMIN,
      },
      {
        status: "RESOLVED",
        changedAt: "2026-12-12T18:10:00.000Z",
        changedBy: DEMO_ADMIN,
        note: "Deployed 24h Redis idempotency cache; zero duplicates over 48h soak test.",
      },
    ],
  },
  {
    requestId: "FD-20261210-5E9A3D",
    fullName: "Grace Villanueva",
    email: "grace.v@pacificcommerce.ph",
    company: "Pacific Commerce",
    serviceCategory: "Cloud & Infrastructure",
    subject: "Configure preview environment variables on Vercel",
    description:
      "Need isolated staging credentials configured for PR preview deployments without risking writes to the production Airtable base.",
    priority: "LOW",
    status: "CLOSED",
    createdAt: "2026-12-10T09:05:00.000Z",
    updatedAt: "2026-12-11T16:30:00.000Z",
    internalNotes: `[2026-12-10T17:05:00.000Z | ${DEMO_ADMIN}] Scoped separate Vercel Preview env vars and verified PR build.`,
    statusHistory: [
      {
        status: "NEW",
        changedAt: "2026-12-10T09:05:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "RESOLVED",
        changedAt: "2026-12-10T17:00:00.000Z",
        changedBy: DEMO_ADMIN,
      },
      {
        status: "CLOSED",
        changedAt: "2026-12-11T16:30:00.000Z",
        changedBy: DEMO_ADMIN,
        note: "Confirmed staging isolation and closed ticket.",
      },
    ],
  },
  {
    requestId: "FD-20261210-0C6F1B",
    fullName: "Owen Gallagher",
    email: "owen@cedarconsulting.co.uk",
    company: "Cedar Advisory",
    serviceCategory: "Technical Support",
    subject: "Export monthly resolved ticket summary for client QBR",
    description:
      "Could we filter resolved requests by date range so our account leads can include turnaround times in quarterly business reviews?",
    priority: "LOW",
    status: "IN_REVIEW",
    createdAt: "2026-12-10T04:40:00.000Z",
    updatedAt: "2026-12-10T11:00:00.000Z",
    internalNotes: `[2026-12-10T11:05:00.000Z | ${DEMO_ADMIN}] Shared temporary Airtable Resolved Requests CSV export link.`,
    statusHistory: [
      {
        status: "NEW",
        changedAt: "2026-12-10T04:40:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_REVIEW",
        changedAt: "2026-12-10T11:00:00.000Z",
        changedBy: DEMO_ADMIN,
        note: "Logged as Q1 reporting enhancement candidate.",
      },
    ],
  },
];

export function cloneDemoRequests(): DemoRequest[] {
  return INITIAL_DEMO_REQUESTS.map((item) => ({
    ...item,
    statusHistory: item.statusHistory.map((entry) => ({ ...entry })),
  }));
}