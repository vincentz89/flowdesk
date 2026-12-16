import type { AirtableRecord } from "@/lib/airtable/client";
import type {
  RequestPriority,
  RequestStatus,
  ServiceRequest,
  StatusHistoryEntry,
} from "@/types/request";

export interface AirtableRequestFields {
  "Request ID": string;
  "Full Name": string;
  Email: string;
  Company?: string;
  "Service Category": string;
  Subject: string;
  Description: string;
  Priority: RequestPriority;
  Status: RequestStatus;
  Source?: string;
  "Created At": string;
  "Updated At": string;
  "Status History"?: string;
  "Internal Notes"?: string;
}

function parseStatusHistory(raw?: string): StatusHistoryEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StatusHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function mapAirtableToRequest(
  record: AirtableRecord<AirtableRequestFields>
): ServiceRequest {
  const f = record.fields;
  return {
    id: record.id,
    requestId: f["Request ID"] ?? "",
    fullName: f["Full Name"] ?? "",
    email: f.Email ?? "",
    company: f.Company ?? "",
    serviceCategory: f["Service Category"] ?? "Technical Support",
    subject: f.Subject ?? "",
    description: f.Description ?? "",
    priority: f.Priority ?? "NORMAL",
    status: f.Status ?? "NEW",
    source: f.Source ?? "Web Portal",
    createdAt: f["Created At"] ?? record.createdTime,
    updatedAt: f["Updated At"] ?? record.createdTime,
    statusHistory: parseStatusHistory(f["Status History"]),
    internalNotes: f["Internal Notes"] ?? "",
  };
}

export function mapRequestToAirtableFields(
  input: Omit<ServiceRequest, "id">
): AirtableRequestFields {
  return {
    "Request ID": input.requestId,
    "Full Name": input.fullName,
    Email: input.email,
    Company: input.company,
    "Service Category": input.serviceCategory,
    Subject: input.subject,
    Description: input.description,
    Priority: input.priority,
    Status: input.status,
    Source: input.source,
    "Created At": input.createdAt,
    "Updated At": input.updatedAt,
    "Status History": JSON.stringify(input.statusHistory),
    "Internal Notes": input.internalNotes,
  };
}