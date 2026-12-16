import { GraphQLError } from "graphql";
import { describe, expect, it, vi } from "vitest";
import { AirtableApiError } from "@/lib/airtable/client";
import type { GraphQLContext } from "@/lib/graphql/context";
import { resolvers } from "@/lib/graphql/resolvers";
import { RequestService } from "@/services/request.service";
import type { ServiceRequest } from "@/types/request";

const adminCtx: GraphQLContext = {
  adminEmail: "admin@flowdesk.test",
  isAdmin: true,
  clientIp: "10.0.0.1",
};

const guestCtx: GraphQLContext = {
  adminEmail: null,
  isAdmin: false,
  clientIp: "10.0.0.2",
};

const mockRecord: ServiceRequest = {
  id: "rec500",
  requestId: "FD-20261215-998877",
  fullName: "Casey Reyes",
  email: "casey@example.com",
  company: "Contoso",
  serviceCategory: "API Integration",
  subject: "Webhook replacement",
  description: "Replace legacy sync with GraphQL and Airtable.",
  priority: "HIGH",
  status: "NEW",
  source: "FlowDesk Web Portal",
  createdAt: "2026-12-15T11:00:00.000Z",
  updatedAt: "2026-12-15T11:00:00.000Z",
  statusHistory: [],
  internalNotes: "",
};

describe("GraphQL resolvers", () => {
  it("blocks unauthenticated users from admin queries and mutations", async () => {
    await expect(
      resolvers.Query.requests(null, {}, guestCtx)
    ).rejects.toMatchObject({
      extensions: { code: "UNAUTHORIZED" },
    });

    await expect(
      resolvers.Query.dashboardSummary(null, {}, guestCtx)
    ).rejects.toMatchObject({
      extensions: { code: "UNAUTHORIZED" },
    });

    await expect(
      resolvers.Mutation.updateRequestStatus(
        null,
        { requestId: "FD-20261215-998877", status: "IN_PROGRESS" },
        guestCtx
      )
    ).rejects.toMatchObject({
      extensions: { code: "UNAUTHORIZED" },
    });
  });

  it("allows public submitRequest without admin login", async () => {
    vi.spyOn(RequestService.prototype, "submitRequest").mockResolvedValue(mockRecord);

    const response = await resolvers.Mutation.submitRequest(
      null,
      {
        input: {
          fullName: "Casey Reyes",
          email: "casey@example.com",
          serviceCategory: "API Integration",
          subject: "Webhook replacement",
          description: "Replace legacy sync with GraphQL and Airtable.",
          priority: "HIGH",
        },
      },
      { ...guestCtx, clientIp: "10.0.0.10" }
    );

    expect(response.success).toBe(true);
    expect(response.requestId).toBe("FD-20261215-998877");
  });

  it("allows public tracking via requestByPublicId without exposing PII", async () => {
    vi.spyOn(RequestService.prototype, "getPublicRequest").mockResolvedValue({
      requestId: mockRecord.requestId,
      status: mockRecord.status,
      serviceCategory: mockRecord.serviceCategory,
      createdAt: mockRecord.createdAt,
      updatedAt: mockRecord.updatedAt,
    });

    const result = await resolvers.Query.requestByPublicId(
      null,
      { requestId: mockRecord.requestId },
      { ...guestCtx, clientIp: "10.0.0.11" }
    );

    expect(result?.requestId).toBe("FD-20261215-998877");
    expect(result).not.toHaveProperty("email");
  });

  it("allows authorized admins to query requests and update status", async () => {
    vi.spyOn(RequestService.prototype, "listRequests").mockResolvedValue({
      items: [mockRecord],
      total: 1,
      page: 1,
      pageSize: 10,
      totalPages: 1,
    });
    vi.spyOn(RequestService.prototype, "updateStatus").mockResolvedValue({
      ...mockRecord,
      status: "RESOLVED",
    });

    const list = await resolvers.Query.requests(null, { filter: { page: 1 } }, adminCtx);
    expect(list.total).toBe(1);

    const updated = await resolvers.Mutation.updateRequestStatus(
      null,
      { requestId: mockRecord.requestId, status: "RESOLVED" },
      adminCtx
    );
    expect(updated.status).toBe("RESOLVED");
  });

  it("maps AirtableApiError to a safe SERVICE_UNAVAILABLE GraphQLError", async () => {
    vi.spyOn(RequestService.prototype, "listRequests").mockRejectedValue(
      new AirtableApiError("Rate limit exceeded", 429)
    );

    await expect(resolvers.Query.requests(null, {}, adminCtx)).rejects.toThrow(
      GraphQLError
    );
    await expect(resolvers.Query.requests(null, {}, adminCtx)).rejects.toMatchObject({
      extensions: { code: "SERVICE_UNAVAILABLE" },
    });
  });

  it("maps NOT_FOUND errors cleanly when request does not exist", async () => {
    vi.spyOn(RequestService.prototype, "updatePriority").mockRejectedValue(
      new Error("REQUEST_NOT_FOUND")
    );

    await expect(
      resolvers.Mutation.updateRequestPriority(
        null,
        { requestId: "FD-20261215-000000", priority: "URGENT" },
        adminCtx
      )
    ).rejects.toMatchObject({
      extensions: { code: "NOT_FOUND" },
    });
  });
});