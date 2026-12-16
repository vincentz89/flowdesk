import fs from "node:fs";
import path from "node:path";

function loadEnvFile(filename) {
  const filePath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(filePath)) return;

  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const token = process.env.AIRTABLE_PERSONAL_ACCESS_TOKEN;
const baseId = process.env.AIRTABLE_BASE_ID;
const tableId = process.env.AIRTABLE_REQUESTS_TABLE_ID || "SERVICE REQUESTS";
const adminEmail =
  (process.env.ADMIN_EMAIL_ALLOWLIST || "ops@flowdesk.dev")
    .split(",")[0]
    .trim();

if (!token || !baseId) {
  console.error(
    "Missing AIRTABLE_PERSONAL_ACCESS_TOKEN or AIRTABLE_BASE_ID in .env.local"
  );
  process.exit(1);
}

const seedRecords = [
  {
    "Request ID": "FD-20261216-8F4A2C",
    "Full Name": "Elena Rostova",
    Email: "elena.rostova@meridianlogistics.io",
    Company: "Meridian Logistics",
    "Service Category": "API Integration",
    Subject: "Bidirectional ERP inventory sync with Shopify Plus",
    Description:
      "We need a fault-tolerant sync pipeline pushing warehouse stock updates from our ERP to Shopify Plus every 5 minutes with rate-limit backoff and dead-letter logging.",
    Priority: "URGENT",
    Status: "IN_REVIEW",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-16T01:15:00.000Z",
    "Updated At": "2026-12-16T01:15:00.000Z",
    "Status History": JSON.stringify([
      {
        status: "NEW",
        changedAt: "2026-12-16T01:15:00.000Z",
        changedBy: "Customer Submission",
      },
    ]),
    "Internal Notes": "",
  },
  {
    "Request ID": "FD-20261215-7B1E9D",
    "Full Name": "Marcus Vance",
    Email: "m.vance@northstarhealth.org",
    Company: "Northstar Health Systems",
    "Service Category": "Workflow Automation",
    Subject: "Automate vendor invoice extraction into accounting ledger",
    Description:
      "Looking to parse incoming PDF invoices sent to our AP inbox, validate totals against PO numbers, and route exceptions to finance managers.",
    Priority: "HIGH",
    Status: "IN_REVIEW",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-15T16:40:00.000Z",
    "Updated At": "2026-12-15T16:40:00.000Z",
    "Status History": JSON.stringify([
      {
        status: "NEW",
        changedAt: "2026-12-15T16:40:00.000Z",
        changedBy: "Customer Submission",
      },
    ]),
    "Internal Notes": "",
  },
  {
    "Request ID": "FD-20261215-3C9D4A",
    "Full Name": "Priya Nair",
    Email: "priya@kestrelfintech.com",
    Company: "Kestrel FinTech",
    "Service Category": "Cloud & Infrastructure",
    Subject: "Production webhook latency spike on eu-central workers",
    Description:
      "P95 processing latency jumped from 180ms to 2.4s after our latest queue worker deployment. Need root-cause profiling and Redis connection pool tuning.",
    Priority: "URGENT",
    Status: "IN_PROGRESS",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-15T09:10:00.000Z",
    "Updated At": "2026-12-15T14:25:00.000Z",
    "Status History": JSON.stringify([
      {
        status: "NEW",
        changedAt: "2026-12-15T09:10:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_REVIEW",
        changedAt: "2026-12-15T10:05:00.000Z",
        changedBy: adminEmail,
        note: "Pulled CloudWatch metrics and worker logs.",
      },
      {
        status: "IN_PROGRESS",
        changedAt: "2026-12-15T14:25:00.000Z",
        changedBy: adminEmail,
        note: "Identified unbounded Redis connections; testing pooled config in staging.",
      },
    ]),
    "Internal Notes": `[2026-12-15T10:12:00.000Z | ${adminEmail}] Confirmed spike correlates with v2.14.0 release.\n[2026-12-15T14:30:00.000Z | ${adminEmail}] Staging load test reduced P95 back to 210ms. Awaiting client maintenance window.`,
  },
  {
    "Request ID": "FD-20261214-5A2F8B",
    "Full Name": "Daniel Reyes",
    Email: "dreyes@harborfreightlabs.com",
    Company: "Harbor Labs",
    "Service Category": "Web Development",
    Subject: "Customer onboarding portal with role-based permissions",
    Description:
      "Build a Next.js self-service onboarding portal allowing partner accounts to upload compliance documents and track verification status.",
    Priority: "HIGH",
    Status: "IN_PROGRESS",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-14T13:20:00.000Z",
    "Updated At": "2026-12-15T11:00:00.000Z",
    "Status History": JSON.stringify([
      {
        status: "NEW",
        changedAt: "2026-12-14T13:20:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_REVIEW",
        changedAt: "2026-12-14T15:00:00.000Z",
        changedBy: adminEmail,
      },
      {
        status: "IN_PROGRESS",
        changedAt: "2026-12-15T11:00:00.000Z",
        changedBy: adminEmail,
        note: "Auth schema and S3 pre-signed upload routes approved.",
      },
    ]),
    "Internal Notes": `[2026-12-15T11:05:00.000Z | ${adminEmail}] Milestone 1 wireframes signed off by client PM.`,
  },
  {
    "Request ID": "FD-20261214-9E6C1F",
    "Full Name": "Hannah Lindqvist",
    Email: "hannah@nordicretail.se",
    Company: "Nordic Retail Group",
    "Service Category": "API Integration",
    Subject: "Migrate legacy REST product catalog to GraphQL gateway",
    Description:
      "Consolidate 3 internal catalog endpoints behind a typed GraphQL layer with 60-second read caching for our storefront team.",
    Priority: "HIGH",
    Status: "IN_REVIEW",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-14T08:45:00.000Z",
    "Updated At": "2026-12-14T17:10:00.000Z",
    "Status History": JSON.stringify([
      {
        status: "NEW",
        changedAt: "2026-12-14T08:45:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_REVIEW",
        changedAt: "2026-12-14T17:10:00.000Z",
        changedBy: adminEmail,
        note: "Reviewing OpenAPI specs for all 3 upstream services.",
      },
    ]),
    "Internal Notes": `[2026-12-14T17:15:00.000Z | ${adminEmail}] Requested sandbox API keys from Nordic engineering team.`,
  },
  {
    "Request ID": "FD-20261213-4D8B2E",
    "Full Name": "Carlos Mendoza",
    Email: "cmendoza@solarisenergy.co",
    Company: "Solaris Field Ops",
    "Service Category": "Workflow Automation",
    Subject: "Automated Slack & email escalation for overdue field tickets",
    Description:
      "Trigger escalation alerts when high-priority installation tickets remain unassigned for more than 2 hours during business hours.",
    Priority: "NORMAL",
    Status: "IN_PROGRESS",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-13T14:30:00.000Z",
    "Updated At": "2026-12-14T10:15:00.000Z",
    "Status History": JSON.stringify([
      {
        status: "NEW",
        changedAt: "2026-12-13T14:30:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_PROGRESS",
        changedAt: "2026-12-14T10:15:00.000Z",
        changedBy: adminEmail,
      },
    ]),
    "Internal Notes": `[2026-12-14T10:20:00.000Z | ${adminEmail}] Configured SLA view filter and notification payload template.`,
  },
  {
    "Request ID": "FD-20261213-2A7F5C",
    "Full Name": "Rachel Kim",
    Email: "rkim@atelierstudio.design",
    Company: "Atelier Digital",
    "Service Category": "Technical Support",
    Subject: "OAuth callback returning Access Denied for new team admin",
    Description:
      "Added a second operations manager to our GitHub org, but they receive an Access Denied screen on /dashboard login.",
    Priority: "NORMAL",
    Status: "IN_REVIEW",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-13T07:50:00.000Z",
    "Updated At": "2026-12-13T11:20:00.000Z",
    "Status History": JSON.stringify([
      {
        status: "NEW",
        changedAt: "2026-12-13T07:50:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_REVIEW",
        changedAt: "2026-12-13T11:20:00.000Z",
        changedBy: adminEmail,
        note: "Checking primary GitHub email vs ADMIN_EMAIL_ALLOWLIST.",
      },
    ]),
    "Internal Notes": `[2026-12-13T11:25:00.000Z | ${adminEmail}] User has GitHub privacy email enabled; requested exact email address.`,
  },
  {
    "Request ID": "FD-20261212-6C1A9E",
    "Full Name": "David Okafor",
    Email: "d.okafor@veritasfreight.com",
    Company: "Veritas Freight",
    "Service Category": "Consulting",
    Subject: "Architecture review for multi-tenant PostgreSQL migration",
    Description:
      "Need an evaluation of row-level security vs schema-per-tenant isolation before migrating 40k client shipment records off legacy spreadsheets.",
    Priority: "HIGH",
    Status: "RESOLVED",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-12T10:00:00.000Z",
    "Updated At": "2026-12-14T16:45:00.000Z",
    "Status History": JSON.stringify([
      {
        status: "NEW",
        changedAt: "2026-12-12T10:00:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_PROGRESS",
        changedAt: "2026-12-12T14:00:00.000Z",
        changedBy: adminEmail,
      },
      {
        status: "RESOLVED",
        changedAt: "2026-12-14T16:45:00.000Z",
        changedBy: adminEmail,
        note: "Delivered ADR document comparing RLS and pooler limits.",
      },
    ]),
    "Internal Notes": `[2026-12-14T16:50:00.000Z | ${adminEmail}] Recommended shared schema + PostgreSQL RLS with composite tenant_id indexes.`,
  },
  {
    "Request ID": "FD-20261211-1F3E7B",
    "Full Name": "Sofia Alvarez",
    Email: "sofia@brightpath-ed.org",
    Company: "BrightPath Education",
    "Service Category": "Web Development",
    Subject: "WCAG AAA contrast & keyboard navigation audit on public forms",
    Description:
      "Public grant application forms fail contrast checks in Windows dark mode and need full keyboard accessibility compliance.",
    Priority: "NORMAL",
    Status: "RESOLVED",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-11T11:30:00.000Z",
    "Updated At": "2026-12-13T15:00:00.000Z",
    "Status History": JSON.stringify([
      {
        status: "NEW",
        changedAt: "2026-12-11T11:30:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_PROGRESS",
        changedAt: "2026-12-12T09:00:00.000Z",
        changedBy: adminEmail,
      },
      {
        status: "RESOLVED",
        changedAt: "2026-12-13T15:00:00.000Z",
        changedBy: adminEmail,
        note: "Enforced 7:1 palette and explicit light color-scheme on native selects.",
      },
    ]),
    "Internal Notes": `[2026-12-13T15:05:00.000Z | ${adminEmail}] Verified with Lighthouse Accessibility score 100.`,
  },
  {
    "Request ID": "FD-20261211-8B4D2A",
    "Full Name": "Liam Chen",
    Email: "lchen@apexmanufacturing.io",
    Company: "Apex Manufacturing",
    "Service Category": "API Integration",
    Subject: "Add idempotency keys to inbound purchase order webhook",
    Description:
      "Duplicate webhook retries from our supplier portal are creating duplicate PO drafts. Need request hashing and idempotency guards.",
    Priority: "NORMAL",
    Status: "RESOLVED",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-11T06:20:00.000Z",
    "Updated At": "2026-12-12T18:10:00.000Z",
    "Status History": JSON.stringify([
      {
        status: "NEW",
        changedAt: "2026-12-11T06:20:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_PROGRESS",
        changedAt: "2026-12-11T12:00:00.000Z",
        changedBy: adminEmail,
      },
      {
        status: "RESOLVED",
        changedAt: "2026-12-12T18:10:00.000Z",
        changedBy: adminEmail,
        note: "Deployed 24h Redis idempotency cache; zero duplicates over 48h soak test.",
      },
    ]),
    "Internal Notes": `[2026-12-12T18:12:00.000Z | ${adminEmail}] Client confirmed duplicate PO issue is fully resolved.`,
  },
  {
    "Request ID": "FD-20261210-5E9A3D",
    "Full Name": "Grace Villanueva",
    Email: "grace.v@pacificcommerce.ph",
    Company: "Pacific Commerce",
    "Service Category": "Cloud & Infrastructure",
    Subject: "Configure preview environment variables on Vercel",
    Description:
      "Need isolated staging credentials configured for PR preview deployments without risking writes to the production Airtable base.",
    Priority: "LOW",
    Status: "CLOSED",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-10T09:05:00.000Z",
    "Updated At": "2026-12-11T16:30:00.000Z",
    "Status History": JSON.stringify([
      {
        status: "NEW",
        changedAt: "2026-12-10T09:05:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "RESOLVED",
        changedAt: "2026-12-10T17:00:00.000Z",
        changedBy: adminEmail,
      },
      {
        status: "CLOSED",
        changedAt: "2026-12-11T16:30:00.000Z",
        changedBy: adminEmail,
        note: "Confirmed staging isolation and closed ticket.",
      },
    ]),
    "Internal Notes": `[2026-12-10T17:05:00.000Z | ${adminEmail}] Scoped separate Vercel Preview env vars and verified PR build.`,
  },
  {
    "Request ID": "FD-20261210-0C6F1B",
    "Full Name": "Owen Gallagher",
    Email: "owen@cedarconsulting.co.uk",
    Company: "Cedar Advisory",
    "Service Category": "Technical Support",
    Subject: "Export monthly resolved ticket summary for client QBR",
    Description:
      "Could we filter resolved requests by date range so our account leads can include turnaround times in quarterly business reviews?",
    Priority: "LOW",
    Status: "IN_REVIEW",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-10T04:40:00.000Z",
    "Updated At": "2026-12-10T11:00:00.000Z",
    "Status History": JSON.stringify([
      {
        status: "NEW",
        changedAt: "2026-12-10T04:40:00.000Z",
        changedBy: "Customer Submission",
      },
      {
        status: "IN_REVIEW",
        changedAt: "2026-12-10T11:00:00.000Z",
        changedBy: adminEmail,
        note: "Logged as Q1 reporting enhancement candidate.",
      },
    ]),
    "Internal Notes": `[2026-12-10T11:05:00.000Z | ${adminEmail}] Shared temporary Airtable Resolved Requests CSV export link.`,
  },
];

async function createBatch(batch) {
  const url = `https://api.airtable.com/v0/${encodeURIComponent(
    baseId
  )}/${encodeURIComponent(tableId)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      records: batch.map((fields) => ({ fields })),
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Airtable API error (${res.status}): ${body}`);
  }

  return res.json();
}

async function main() {
  console.log(`Seeding ${seedRecords.length} realistic requests into "${tableId}"...`);
  let createdCount = 0;

  for (let i = 0; i < seedRecords.length; i += 10) {
    const chunk = seedRecords.slice(i, i + 10);
    const data = await createBatch(chunk);
    createdCount += data.records.length;
    console.log(
      `Batch ${Math.floor(i / 10) + 1}: created ${data.records.length} records.`
    );
  }

  console.log(`\nDone! Inserted ${createdCount} records.`);
  console.log("Sample IDs to test on /track:");
  console.log("  - FD-20261215-3C9D4A (IN_PROGRESS)");
  console.log("  - FD-20261212-6C1A9E (RESOLVED)");
  console.log("  - FD-20261216-8F4A2C (NEW)");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});