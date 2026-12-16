import { describe, expect, it } from "vitest";
import {
  addInternalNoteSchema,
  publicRequestIdSchema,
  sanitizeText,
  submitRequestSchema,
  updatePrioritySchema,
  updateStatusSchema,
} from "@/lib/validation/request.schema";

describe("request validation schemas", () => {
  it("normalizes email and strips HTML tags from text fields", () => {
    const parsed = submitRequestSchema.parse({
      fullName: "  <b>Jane Doe</b>  ",
      email: "  Jane.Doe@Example.COM ",
      company: "<script>alert(1)</script>Acme Corp",
      serviceCategory: "API Integration",
      subject: "Connect ERP <i>Sync</i>",
      description: "We need an automated Airtable and GraphQL integration.",
      priority: "HIGH",
    });

    expect(parsed.fullName).toBe("Jane Doe");
    expect(parsed.email).toBe("jane.doe@example.com");
    expect(parsed.company).toBe("alert(1)Acme Corp");
    expect(parsed.subject).toBe("Connect ERP Sync");
    expect(parsed.additionalInfo).toBe("");
    expect(parsed.website).toBe("");
  });

  it("rejects submissions when the honeypot field is filled", () => {
    const result = submitRequestSchema.safeParse({
      fullName: "Bot User",
      email: "bot@example.com",
      serviceCategory: "Web Development",
      subject: "Spam inquiry",
      description: "Automated submission attempt with honeypot populated.",
      website: "https://spam.example",
    });

    expect(result.success).toBe(false);
  });

  it("validates public request ID format and uppercases input", () => {
    expect(publicRequestIdSchema.parse("  fd-20261215-a1b2c3 ")).toBe(
      "FD-20261215-A1B2C3"
    );
    expect(publicRequestIdSchema.safeParse("rec1234567890").success).toBe(false);
  });

  it("validates status, priority, and internal note schemas", () => {
    expect(
      updateStatusSchema.parse({
        requestId: "FD-20261215-A1B2C3",
        status: "IN_PROGRESS",
        note: "Assigned to backend team",
      }).status
    ).toBe("IN_PROGRESS");

    expect(
      updatePrioritySchema.parse({
        requestId: "FD-20261215-A1B2C3",
        priority: "URGENT",
      }).priority
    ).toBe("URGENT");

    expect(
      addInternalNoteSchema.safeParse({
        requestId: "FD-20261215-A1B2C3",
        note: "   ",
      }).success
    ).toBe(false);

    expect(sanitizeText("Hello\u0000 <b>World</b>")).toBe("Hello World");
  });
});