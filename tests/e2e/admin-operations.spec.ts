import { expect, test } from "@playwright/test";

test("administrator can inspect a case, apply a legal transition and see its audit entry", async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[name="email"]').fill("admin@crs.local");
  await page.locator('input[name="password"]').fill("admin12345");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Operations overview" })).toBeVisible();

  await page.goto("/admin/orders");
  const sampleRow = page.getByRole("row", { name: /CRS-SEED-AWAITING-PAYMENT/ });
  await expect(sampleRow).toBeVisible();
  await sampleRow.getByRole("link", { name: /manage/i }).click();

  await expect(page.getByRole("heading", { name: "CRS-SEED-AWAITING-PAYMENT" })).toBeVisible();
  await page.getByLabel("Legal target status").selectOption("FAILED");
  await page.getByLabel("Reason (required)").fill("Browser acceptance test: legal admin failure transition.");
  await page.getByRole("button", { name: "Apply transition" }).click();
  await expect(page.getByRole("status")).toContainText("Case moved to FAILED.");
  await expect(page.getByText("Failed", { exact: true }).first()).toBeVisible();

  await page.goto("/admin/audit");
  await expect(page.getByText("order.transition.failed", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/Browser acceptance test: legal admin failure transition/).first()).toBeVisible();

  await page.goto("/admin/outbox");
  await expect(page.locator("body")).toContainText("[SIMULATION]");
  await expect(page.locator("body")).toContainText("No blockchain was queried");
});
