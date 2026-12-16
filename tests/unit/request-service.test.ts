import { describe, expect, it, vi } from "vitest";
import type { RequestRepository } from "@/lib/airtable/repository";
import { RequestService } from "@/services/request.service";
import type { ServiceRequest } from "@/types/request";

function makeRequest(overrides: Partial<ServiceRequest> = {}): ServiceRequest {
  return {
    id: "rec100",
    requestId: "FD-20261215-AA11BB",
    fullName: "Jordan Santos",
    email: "jordan@company.test",
    company: "Company Inc",
    serviceCategory: "Web Development",
    subject: "Customer portal setup",
    description: "Need a public intake form and admin dashboard.",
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
    internalNotes: "Private admin note",
    ...overrides,
  };
}

describe("RequestService", () => {
  it("submits a validated request with generated reference ID and initial status history", async () => {
    const mockRepo = {
      create: vi.fn(async (payload) => ({ id: "recNew", ...payload })),
    } as unknown as RequestRepository;

    const service = new RequestService(mockRepo);
    const created = await service.submitRequest({
      fullName: "Jordan Santos",
      email: "JORDAN@COMPANY.TEST",
      company: "Company Inc",
      serviceCategory: "Web Development",
      subject: "Portal build",
      description: "Need a full-stack service portal.",
      priority: "HIGH",
      additionalInfo: "Launch target is Q1.",
    });

    expect(created.requestId).toMatch(/^FD-\d{8}-[A-Z0-9]{6}$/);
    expect(created.email).toBe("jordan@company.test");
    expect(created.status).toBe("NEW");
    expect(created.description).toContain("Additional Information:\nLaunch target is Q1.");
    expect(created.statusHistory).toHaveLength(1);
  });

  it("strips private PII and internal notes from public tracking view", async () => {
    const mockRepo = {
      findByRequestId: vi.fn().mockResolvedValue(makeRequest()),
    } as unknown as RequestRepository;

    const service = new RequestService(mockRepo);
    const view = await service.getPublicRequest("fd-20261215-aa11bb");

    expect(view).toEqual({
      requestId: "FD-20261215-AA11BB",
      status: "NEW",
      serviceCategory: "Web Development",
      createdAt: "2026-12-15T09:00:00.000Z",
      updatedAt: "2026-12-15T09:00:00.000Z",
    });
    expect(view).not.toHaveProperty("email");
    expect(view).not.toHaveProperty("internalNotes");
  });

  it("appends to Status History JSON when updating status", async () => {
    const existing = makeRequest();
    const updateMock = vi.fn(async (_id, fields) => ({
      ...existing,
      status: fields.Status,
      statusHistory: JSON.parse(fields["Status History"]),
    }));
    const mockRepo = {
      findByRequestId: vi.fn().mockResolvedValue(existing),
      update: updateMock,
    } as unknown as RequestRepository;

    const service = new RequestService(mockRepo);
    const updated = await service.updateStatus(
      {
        requestId: existing.requestId,
        status: "IN_PROGRESS",
        note: "Work started",
      },
      "admin@flowdesk.test"
    );

    expect(updated.status).toBe("IN_PROGRESS");
    expect(updated.statusHistory).toHaveLength(2);
    expect(updated.statusHistory[1].changedBy).toBe("admin@flowdesk.test");
    expect(updated.statusHistory[1].note).toBe("Work started");
  });

  it("throws REQUEST_NOT_FOUND when updating a missing request", async () => {
    const mockRepo = {
      findByRequestId: vi.fn().mockResolvedValue(null),
    } as unknown as RequestRepository;

    const service = new RequestService(mockRepo);
    await expect(
      service.updateStatus(
        { requestId: "FD-20261215-000000", status: "CLOSED" },
        "admin@flowdesk.test"
      )
    ).rejects.toThrow("REQUEST_NOT_FOUND");
  });

  it("appends timestamped internal notes without overwriting prior notes", async () => {
    const existing = makeRequest({ internalNotes: "[old] Initial triage" });
    const updateMock = vi.fn(async (_id, fields) => ({
      ...existing,
      internalNotes: fields["Internal Notes"],
    }));
    const mockRepo = {
      findByRequestId: vi.fn().mockResolvedValue(existing),
      update: updateMock,
    } as unknown as RequestRepository;

    const service = new RequestService(mockRepo);
    const updated = await service.addInternalNote(
      { requestId: existing.requestId, note: "Waiting on client credentials" },
      "admin@flowdesk.test"
    );

    expect(updated.internalNotes).toContain("[old] Initial triage");
    expect(updated.internalNotes).toContain("admin@flowdesk.test");
    expect(updated.internalNotes).toContain("Waiting on client credentials");
  });

  it("computes dashboard summary counts accurately", async () => {
    const mockRepo = {
      findAll: vi.fn().mockResolvedValue([
        makeRequest({ requestId: "FD-20261215-000001", status: "NEW", priority: "URGENT" }),
        makeRequest({ requestId: "FD-20261215-000002", status: "IN_PROGRESS", priority: "HIGH" }),
        makeRequest({ requestId: "FD-20261215-000003", status: "RESOLVED", priority: "NORMAL" }),
      ]),
    } as unknown as RequestRepository;

    const service = new RequestService(mockRepo);
    const summary = await service.getDashboardSummary();

    expect(summary.total).toBe(3);
    expect(summary.newCount).toBe(1);
    expect(summary.inProgressCount).toBe(1);
    expect(summary.resolvedCount).toBe(1);
    expect(summary.byPriority).toEqual({ low: 0, normal: 1, high: 1, urgent: 1 });
  });
});