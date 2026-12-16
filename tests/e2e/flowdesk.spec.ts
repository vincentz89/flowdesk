import fs from "fs";
import path from "path";
import { expect, test } from "@playwright/test";

const ADMIN_STORAGE_STATE = path.resolve(
  process.cwd(),
  "playwright/.auth/admin.json"
);

test.describe("FlowDesk Public Workflows", () => {
  test("customer submits a service request and receives a reference ID", async ({
    page,
  }) => {
    await page.route("**/api/graphql", async (route) => {
      const body = route.request().postDataJSON();
      if (body?.query?.includes("submitRequest")) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: {
              submitRequest: {
                success: true,
                requestId: "FD-20261215-E2E001",
                message:
                  "Request saved successfully. Use your reference ID to track processing status.",
              },
            },
          }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto("/request");
    await page.locator('input[name="fullName"]').fill("Dana Morales");
    await page.locator('input[name="email"]').fill("dana@example.com");
    await page.locator('input[name="company"]').fill("Vertex Ops");
    await page.locator('select[name="serviceCategory"]').selectOption("API Integration");
    await page.locator('select[name="priority"]').selectOption("HIGH");
    await page.locator('input[name="subject"]').fill("Sync orders to Airtable");
    await page
      .locator('textarea[name="description"]')
      .fill("We need a reliable GraphQL sync layer with retry handling.");

    await page.getByRole("button", { name: "Submit Service Request" }).click();

    await expect(
      page.getByText("Your service request has been saved")
    ).toBeVisible();
    await expect(page.getByText("FD-20261215-E2E001")).toBeVisible();
  });

  test("customer tracks a request and sees only safe public fields", async ({
    page,
  }) => {
    await page.route("**/api/graphql", async (route) => {
      const body = route.request().postDataJSON();
      if (body?.query?.includes("requestByPublicId")) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: {
              requestByPublicId: {
                requestId: "FD-20261215-E2E001",
                status: "IN_PROGRESS",
                serviceCategory: "API Integration",
                createdAt: "2026-12-15T09:00:00.000Z",
                updatedAt: "2026-12-15T10:30:00.000Z",
              },
            },
          }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto("/track");
    await page.getByPlaceholder("FD-20261215-A1B2C3").fill("FD-20261215-E2E001");
    await page.getByRole("button", { name: "Track" }).click();

    await expect(page.getByText("IN_PROGRESS")).toBeVisible();
    await expect(page.getByText("API Integration")).toBeVisible();
    await expect(page.getByText("dana@example.com")).toHaveCount(0);
    await expect(page.getByText("Internal Notes")).toHaveCount(0);
  });

  test("unauthenticated visitor is redirected from /dashboard to sign-in", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/api\/auth\/signin/);
  });
});

test.describe("FlowDesk Admin Dashboard (Authenticated)", () => {
  test.skip(
    !fs.existsSync(ADMIN_STORAGE_STATE),
    "Run Playwright codegen once to save an authenticated admin session at playwright/.auth/admin.json"
  );

  test.use({ storageState: ADMIN_STORAGE_STATE });

  test("admin views requests, updates status, and saves an internal note", async ({
    page,
  }) => {
    let currentStatus = "NEW";
    let currentNotes = "";

    await page.route("**/api/graphql", async (route) => {
      const body = route.request().postDataJSON();
      const query: string = body?.query ?? "";

      if (query.includes("updateRequestStatus")) {
        currentStatus = body.variables.status;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: {
              updateRequestStatus: {
                requestId: "FD-20261215-E2E001",
                status: currentStatus,
                updatedAt: "2026-12-15T11:00:00.000Z",
              },
            },
          }),
        });
        return;
      }

      if (query.includes("addInternalNote")) {
        currentNotes = `[2026-12-15T11:05:00.000Z | admin@flowdesk.test] ${body.variables.note}`;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: {
              addInternalNote: {
                requestId: "FD-20261215-E2E001",
                internalNotes: currentNotes,
                updatedAt: "2026-12-15T11:05:00.000Z",
              },
            },
          }),
        });
        return;
      }

      if (query.includes("DashboardData")) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: {
              dashboardSummary: {
                total: 1,
                newCount: currentStatus === "NEW" ? 1 : 0,
                inReviewCount: 0,
                inProgressCount: currentStatus === "IN_PROGRESS" ? 1 : 0,
                resolvedCount: currentStatus === "RESOLVED" ? 1 : 0,
                closedCount: 0,
                byPriority: { low: 0, normal: 0, high: 1, urgent: 0 },
              },
              requests: {
                total: 1,
                page: 1,
                pageSize: 10,
                totalPages: 1,
                items: [
                  {
                    requestId: "FD-20261215-E2E001",
                    fullName: "Dana Morales",
                    email: "dana@example.com",
                    company: "Vertex Ops",
                    serviceCategory: "API Integration",
                    subject: "Sync orders to Airtable",
                    description: "Reliable GraphQL sync layer.",
                    priority: "HIGH",
                    status: currentStatus,
                    createdAt: "2026-12-15T09:00:00.000Z",
                    updatedAt: "2026-12-15T11:00:00.000Z",
                    internalNotes: currentNotes,
                    statusHistory: [
                      {
                        status: "NEW",
                        changedAt: "2026-12-15T09:00:00.000Z",
                        changedBy: "Customer Submission",
                        note: null,
                      },
                    ],
                  },
                ],
              },
            },
          }),
        });
        return;
      }

      await route.continue();
    });

    await page.goto("/dashboard");
    await expect(page.getByText("FD-20261215-E2E001")).toBeVisible();

    const row = page.locator("tbody tr").first();
    await row.locator("select").nth(1).selectOption("IN_PROGRESS");
    await expect(row.locator("select").nth(1)).toHaveValue("IN_PROGRESS");

    await row.click();
    await page
      .getByPlaceholder("Add internal note...")
      .fill("Verified client API limits");
    await page.getByRole("button", { name: "Save" }).click();

    await expect(page.getByText("Verified client API limits")).toBeVisible();
  });
});