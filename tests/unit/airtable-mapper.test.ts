import { describe, expect, it } from "vitest";
import type { AirtableRecord } from "@/lib/airtable/client";
import {
  type AirtableRequestFields,
  mapAirtableToRequest,
  mapRequestToAirtableFields,
} from "@/lib/airtable/mapper";

describe("Airtable record mapper", () => {
  it("maps an Airtable record into a typed ServiceRequest", () => {
    const record: AirtableRecord<AirtableRequestFields> = {
      id: "recABC123",
      createdTime: "2026-12-15T08:00:00.000Z",
      fields: {
        "Request ID": "FD-20261215-AA11BB",
        "Full Name": "Alex Rivera",
        Email: "alex@acme.test",
        Company: "Acme",
        "Service Category": "Workflow Automation",
        Subject: "Automate intake notifications",
        Description: "Need Zapier alerts when new tickets arrive.",
        Priority: "HIGH",
        Status: "NEW",
        Source: "FlowDesk Web Portal",
        "Created At": "2026-12-15T08:00:00.000Z",
        "Updated At": "2026-12-15T08:05:00.000Z",
        "Status History": JSON.stringify([
          {
            status: "NEW",
            changedAt: "2026-12-15T08:00:00.000Z",
            changedBy: "Customer Submission",
          },
        ]),
        "Internal Notes": "[2026-12-15T08:05:00.000Z | admin@flowdesk.test] Verified scope",
      },
    };

    const mapped = mapAirtableToRequest(record);

    expect(mapped.id).toBe("recABC123");
    expect(mapped.requestId).toBe("FD-20261215-AA11BB");
    expect(mapped.statusHistory).toHaveLength(1);
    expect(mapped.statusHistory[0].status).toBe("NEW");
    expect(mapped.internalNotes).toContain("Verified scope");
  });

  it("falls back to an empty array when Status History JSON is malformed", () => {
    const record: AirtableRecord<AirtableRequestFields> = {
      id: "recBADJSON",
      createdTime: "2026-12-15T08:00:00.000Z",
      fields: {
        "Request ID": "FD-20261215-CC22DD",
        "Full Name": "Sam Lee",
        Email: "sam@example.com",
        "Service Category": "Technical Support",
        Subject: "Portal issue",
        Description: "Unable to view invoice status.",
        Priority: "NORMAL",
        Status: "IN_REVIEW",
        "Created At": "2026-12-15T08:00:00.000Z",
        "Updated At": "2026-12-15T08:00:00.000Z",
        "Status History": "{invalid-json",
      },
    };

    const mapped = mapAirtableToRequest(record);
    expect(mapped.statusHistory).toEqual([]);
  });

  it("serializes a ServiceRequest payload back into Airtable fields", () => {
    const fields = mapRequestToAirtableFields({
      requestId: "FD-20261215-EE33FF",
      fullName: "Morgan Cruz",
      email: "morgan@example.com",
      company: "Northwind",
      serviceCategory: "Web Development",
      subject: "Landing page redesign",
      description: "Build a responsive SaaS portal.",
      priority: "NORMAL",
      status: "NEW",
      source: "FlowDesk Web Portal",
      createdAt: "2026-12-15T09:00:00.000Z",
      updatedAt: "2026-12-15T09:00:00.000Z",
      statusHistory: [
        {
          status: "NEW",
          changedAt: "2026-12-15T09:00:00.000Z",
          changedBy: "Customer Submission",
        },
      ],
      internalNotes: "",
    });

    expect(fields["Request ID"]).toBe("FD-20261215-EE33FF");
    expect(JSON.parse(fields["Status History"] ?? "[]")).toHaveLength(1);
  });
});