export type RequestStatus =
  | "NEW"
  | "IN_REVIEW"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "CLOSED";

export type RequestPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export interface StatusHistoryEntry {
  status: RequestStatus;
  changedAt: string;
  changedBy: string;
  note?: string;
}

export interface ServiceRequest {
  id: string;
  requestId: string;
  fullName: string;
  email: string;
  company: string;
  serviceCategory: string;
  subject: string;
  description: string;
  priority: RequestPriority;
  status: RequestStatus;
  source: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: StatusHistoryEntry[];
  internalNotes: string;
}

export interface PublicRequestView {
  requestId: string;
  status: RequestStatus;
  serviceCategory: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardSummary {
  total: number;
  newCount: number;
  inReviewCount: number;
  inProgressCount: number;
  resolvedCount: number;
  closedCount: number;
  byPriority: {
    low: number;
    normal: number;
    high: number;
    urgent: number;
  };
  recentRequests: ServiceRequest[];
}

export interface RequestsFilter {
  search?: string;
  status?: RequestStatus;
  priority?: RequestPriority;
  page?: number;
  pageSize?: number;
}

export interface PaginatedRequests {
  items: ServiceRequest[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}