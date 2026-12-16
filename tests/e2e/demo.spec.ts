import { expect, test } from "@playwright/test";

test.describe("Public Interactive Demo Dashboard (/demo)", () => {
  test("loads publicly with zero GraphQL calls and supports pagination, filtering, and local edits", async ({
    page,
  }) => {
    const graphqlRequests: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/api/graphql")) {
        graphqlRequests.push(req.url());
      }
    });

    await page.goto("/demo");

    // 1. Public access check (no OAuth redirect) and initial dataset state
    await expect(page).toHaveURL(/\/demo$/);
    await expect(
      page.getByRole("heading", { name: "FlowDesk Operations (Demo)" })
    ).toBeVisible();
    await expect(page.getByText("Interactive Demo Mode — No Login Required")).toBeVisible();
    await expect(page.getByText("Page 1 of 2 (12 matching)")).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(10);

    // Pre-selected detail panel shows FD-20261215-3C9D4A
    const detailPanel = page.locator("aside");
    await expect(detailPanel).toContainText("FD-20261215-3C9D4A");
    await expect(detailPanel).toContainText(
      "Production webhook latency spike on eu-central workers"
    );

    // 2. Pagination: Page 1 -> Page 2 -> Page 1
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Page 2 of 2 (12 matching)")).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(2);
    await expect(page.locator("tbody")).toContainText("FD-20261210-5E9A3D");
    await expect(page.locator("tbody")).toContainText("Grace Villanueva");

    await page.getByRole("button", { name: "Previous", exact: true }).click();
    await expect(page.getByText("Page 1 of 2 (12 matching)")).toBeVisible();

    // 3. Status filtering
    const statusFilter = page.getByLabel("Filter by status");
    await statusFilter.selectOption("RESOLVED");
    await expect(page.getByText("Page 1 of 1 (3 matching)")).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(3);
    await expect(page.locator("tbody")).toContainText("FD-20261212-6C1A9E");

    await statusFilter.selectOption("");
    await expect(page.getByText("Page 1 of 2 (12 matching)")).toBeVisible();

    // 4. Search filtering
    const searchInput = page.getByLabel("Search sample requests");
    await searchInput.fill("Meridian");
    await expect(page.getByText("Page 1 of 1 (1 matching)")).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.locator("tbody")).toContainText("FD-20261216-8F4A2C");

    // 5. Select row and test local inline edits (status, priority, internal note)
    await page.locator("tbody tr").first().click();
    await expect(detailPanel).toContainText("FD-20261216-8F4A2C");
    await expect(detailPanel).toContainText("No internal notes yet.");

    const kpiSection = page.locator("section").filter({ hasText: "Total Requests" }).first();
    const resolvedCard = kpiSection.locator("div").filter({ hasText: "Resolved" }).first();
    const newCard = kpiSection.locator("div").filter({ hasText: "New" }).first();

    await expect(newCard).toContainText("2");
    await expect(resolvedCard).toContainText("3");

    await page
      .getByLabel("Status for FD-20261216-8F4A2C")
      .selectOption("RESOLVED");
    await page
      .getByLabel("Priority for FD-20261216-8F4A2C")
      .selectOption("LOW");

    await expect(newCard).toContainText("1");
    await expect(resolvedCard).toContainText("4");
    await expect(detailPanel).toContainText("Updated locally in Interactive Demo Mode.");

    const testNote = "Verified ERP sync retry policy during demo walkthrough.";
    await page.getByLabel("Add internal note").fill(testNote);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(detailPanel).toContainText(testNote);

    // 6. Reset Demo Data restores original counts, filters, and selection
    await page.getByRole("button", { name: "Reset Demo Data" }).click();
    await expect(searchInput).toHaveValue("");
    await expect(statusFilter).toHaveValue("");
    await expect(page.getByText("Page 1 of 2 (12 matching)")).toBeVisible();
    await expect(newCard).toContainText("2");
    await expect(resolvedCard).toContainText("3");
    await expect(detailPanel).toContainText("FD-20261215-3C9D4A");

    // 7. Confirm zero backend GraphQL or Airtable calls occurred
    expect(graphqlRequests).toHaveLength(0);
  });
});