import { RequestRepository } from "@/lib/airtable/repository";
import { generateRequestId } from "@/lib/utils/rate-limit";
import {
  addInternalNoteSchema,
  publicRequestIdSchema,
  submitRequestSchema,
  updatePrioritySchema,
  updateStatusSchema,
} from "@/lib/validation/request.schema";
import type {
  DashboardSummary,
  PaginatedRequests,
  PublicRequestView,
  RequestsFilter,
  ServiceRequest,
  StatusHistoryEntry,
} from "@/types/request";

export class RequestService {
  constructor(private readonly repository: RequestRepository = new RequestRepository()) {}

  public async submitRequest(rawInput: unknown): Promise<ServiceRequest> {
    const data = submitRequestSchema.parse(rawInput);
    const now = new Date().toISOString();
    const requestId = generateRequestId();

    const fullDescription = data.additionalInfo
      ? `${data.description}\n\nAdditional Information:\n${data.additionalInfo}`
      : data.description;

    const initialHistory: StatusHistoryEntry[] = [
      {
        status: "NEW",
        changedAt: now,
        changedBy: "Customer Submission",
      },
    ];

    return this.repository.create({
      requestId,
      fullName: data.fullName,
      email: data.email,
      company: data.company,
      serviceCategory: data.serviceCategory,
      subject: data.subject,
      description: fullDescription,
      priority: data.priority,
      status: "NEW",
      source: "FlowDesk Web Portal",
      createdAt: now,
      updatedAt: now,
      statusHistory: initialHistory,
      internalNotes: "",
    });
  }

  public async listRequests(filter: RequestsFilter = {}): Promise<PaginatedRequests> {
    const all = await this.repository.findAll();
    const search = filter.search?.trim().toLowerCase();

    const filtered = all.filter((req) => {
      if (filter.status && req.status !== filter.status) return false;
      if (filter.priority && req.priority !== filter.priority) return false;
      if (search) {
        const haystack = [
          req.requestId,
          req.fullName,
          req.email,
          req.company,
          req.subject,
          req.serviceCategory,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });

    const page = Math.max(1, filter.page ?? 1);
    const pageSize = Math.min(50, Math.max(1, filter.pageSize ?? 10));
    const start = (page - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
    };
  }

  public async getRequestById(requestId: string): Promise<ServiceRequest | null> {
    return this.repository.findByRequestId(requestId);
  }

  public async getPublicRequest(rawRequestId: string): Promise<PublicRequestView | null> {
    const requestId = publicRequestIdSchema.parse(rawRequestId);
    const record = await this.repository.findByRequestId(requestId);
    if (!record) return null;

    return {
      requestId: record.requestId,
      status: record.status,
      serviceCategory: record.serviceCategory,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  public async updateStatus(
    rawInput: unknown,
    adminEmail: string
  ): Promise<ServiceRequest> {
    const { requestId, status, note } = updateStatusSchema.parse(rawInput);
    const existing = await this.repository.findByRequestId(requestId);
    if (!existing) {
      throw new Error("REQUEST_NOT_FOUND");
    }

    const now = new Date().toISOString();
    const nextHistory: StatusHistoryEntry[] = [
      ...existing.statusHistory,
      {
        status,
        changedAt: now,
        changedBy: adminEmail,
        note,
      },
    ];

    return this.repository.update(existing.id, {
      Status: status,
      "Updated At": now,
      "Status History": JSON.stringify(nextHistory),
    });
  }

  public async updatePriority(rawInput: unknown): Promise<ServiceRequest> {
    const { requestId, priority } = updatePrioritySchema.parse(rawInput);
    const existing = await this.repository.findByRequestId(requestId);
    if (!existing) {
      throw new Error("REQUEST_NOT_FOUND");
    }

    const now = new Date().toISOString();
    return this.repository.update(existing.id, {
      Priority: priority,
      "Updated At": now,
    });
  }

  public async addInternalNote(
    rawInput: unknown,
    adminEmail: string
  ): Promise<ServiceRequest> {
    const { requestId, note } = addInternalNoteSchema.parse(rawInput);
    const existing = await this.repository.findByRequestId(requestId);
    if (!existing) {
      throw new Error("REQUEST_NOT_FOUND");
    }

    const now = new Date().toISOString();
    const formattedEntry = `[${now} | ${adminEmail}] ${note}`;
    const combinedNotes = existing.internalNotes
      ? `${existing.internalNotes}\n\n${formattedEntry}`
      : formattedEntry;

    return this.repository.update(existing.id, {
      "Internal Notes": combinedNotes,
      "Updated At": now,
    });
  }

  public async getDashboardSummary(): Promise<DashboardSummary> {
    const all = await this.repository.findAll();

    return {
      total: all.length,
      newCount: all.filter((r) => r.status === "NEW").length,
      inReviewCount: all.filter((r) => r.status === "IN_REVIEW").length,
      inProgressCount: all.filter((r) => r.status === "IN_PROGRESS").length,
      resolvedCount: all.filter((r) => r.status === "RESOLVED").length,
      closedCount: all.filter((r) => r.status === "CLOSED").length,
      byPriority: {
        low: all.filter((r) => r.priority === "LOW").length,
        normal: all.filter((r) => r.priority === "NORMAL").length,
        high: all.filter((r) => r.priority === "HIGH").length,
        urgent: all.filter((r) => r.priority === "URGENT").length,
      },
      recentRequests: all.slice(0, 5),
    };
  }
}