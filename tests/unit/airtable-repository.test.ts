import { describe, expect, it, vi } from "vitest";
import type { AirtableClient, AirtableRecord } from "@/lib/airtable/client";
import type { AirtableRequestFields } from "@/lib/airtable/mapper";
import { RequestRepository } from "@/lib/airtable/repository";

const sampleRecord: AirtableRecord<AirtableRequestFields> = {
  id: "rec001",
  createdTime: "2026-12-15T10:00:00.000Z",
  fields: {
    "Request ID": "FD-20261215-112233",
    "Full Name": "Taylor Kim",
    Email: "taylor@example.com",
    Company: "Globex",
    "Service Category": "Consulting",
    Subject: "Architecture audit",
    Description: "Review GraphQL caching and rate limits.",
    Priority: "HIGH",
    Status: "NEW",
    Source: "FlowDesk Web Portal",
    "Created At": "2026-12-15T10:00:00.000Z",
    "Updated At": "2026-12-15T10:00:00.000Z",
    "Status History": "[]",
    "Internal Notes": "",
  },
};

function createMockClient() {
  return {
    listRecords: vi.fn(),
    getRecord: vi.fn(),
    createRecord: vi.fn(),
    updateRecord: vi.fn(),
    invalidateCache: vi.fn(),
  };
}

describe("RequestRepository (mocked Airtable)", () => {
  it("lists and maps all records", async () => {
    const mockClient = createMockClient();
    mockClient.listRecords.mockResolvedValue([sampleRecord]);
    const repo = new RequestRepository(mockClient as unknown as AirtableClient);

    const results = await repo.findAll();

    expect(mockClient.listRecords).toHaveBeenCalledTimes(1);
    expect(results).toHaveLength(1);
    expect(results[0].requestId).toBe("FD-20261215-112233");
  });

  it("escapes single quotes when filtering by Request ID", async () => {
    const mockClient = createMockClient();
    mockClient.listRecords.mockResolvedValue([]);
    const repo = new RequestRepository(mockClient as unknown as AirtableClient);

    const result = await repo.findByRequestId("FD-'INJECT'");

    expect(result).toBeNull();
    expect(mockClient.listRecords).toHaveBeenCalledWith({
      filterByFormula: "{Request ID} = 'FD-\\'INJECT\\''",
      maxRecords: 1,
    });
  });

  it("returns null when getRecord throws", async () => {
    const mockClient = createMockClient();
    mockClient.getRecord.mockRejectedValue(new Error("Not found"));
    const repo = new RequestRepository(mockClient as unknown as AirtableClient);

    const result = await repo.findByRecordId("recMissing");
    expect(result).toBeNull();
  });

  it("creates and updates records through AirtableClient", async () => {
    const mockClient = createMockClient();
    mockClient.createRecord.mockResolvedValue(sampleRecord);
    mockClient.updateRecord.mockResolvedValue({
      ...sampleRecord,
      fields: { ...sampleRecord.fields, Status: "RESOLVED" },
    });
    const repo = new RequestRepository(mockClient as unknown as AirtableClient);

    const created = await repo.create({
      requestId: "FD-20261215-112233",
      fullName: "Taylor Kim",
      email: "taylor@example.com",
      company: "Globex",
      serviceCategory: "Consulting",
      subject: "Architecture audit",
      description: "Review GraphQL caching and rate limits.",
      priority: "HIGH",
      status: "NEW",
      source: "FlowDesk Web Portal",
      createdAt: "2026-12-15T10:00:00.000Z",
      updatedAt: "2026-12-15T10:00:00.000Z",
      statusHistory: [],
      internalNotes: "",
    });
    expect(created.id).toBe("rec001");

    const updated = await repo.update("rec001", { Status: "RESOLVED" });
    expect(updated.status).toBe("RESOLVED");
  });
});