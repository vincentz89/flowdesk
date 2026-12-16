import { z } from "zod";

export const SERVICE_CATEGORIES = [
  "Web Development",
  "API Integration",
  "Workflow Automation",
  "Technical Support",
  "Cloud & Infrastructure",
  "Consulting",
] as const;

export const REQUEST_STATUSES = [
  "NEW",
  "IN_REVIEW",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
] as const;

export const REQUEST_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;

export function sanitizeText(value: string): string {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

export const submitRequestSchema = z.object({
  fullName: z.string().trim().min(2).max(100).transform(sanitizeText),
  email: z.string().trim().toLowerCase().email().max(160),
  company: z.string().max(120).optional().default("").transform(sanitizeText),
  serviceCategory: z.enum(SERVICE_CATEGORIES),
  subject: z.string().trim().min(4).max(150).transform(sanitizeText),
  description: z.string().trim().min(10).max(4000).transform(sanitizeText),
  priority: z.enum(REQUEST_PRIORITIES).default("NORMAL"),
  additionalInfo: z
    .string()
    .max(1500)
    .optional()
    .default("")
    .transform(sanitizeText),
  website: z.string().max(0, "Invalid submission").optional().default(""),
});

export const updateStatusSchema = z.object({
  requestId: z.string().trim().min(4).max(40).transform(sanitizeText),
  status: z.enum(REQUEST_STATUSES),
  note: z
    .string()
    .max(500)
    .optional()
    .transform((v) => (v ? sanitizeText(v) : undefined)),
});

export const updatePrioritySchema = z.object({
  requestId: z.string().trim().min(4).max(40).transform(sanitizeText),
  priority: z.enum(REQUEST_PRIORITIES),
});

export const addInternalNoteSchema = z.object({
  requestId: z.string().trim().min(4).max(40).transform(sanitizeText),
  note: z.string().trim().min(1).max(2000).transform(sanitizeText),
});

export const publicRequestIdSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^FD-\d{8}-[A-Z0-9]{6}$/, "Invalid request reference format");

export type SubmitRequestFormValues = z.input<typeof submitRequestSchema>;
export type SubmitRequestInput = z.output<typeof submitRequestSchema>;