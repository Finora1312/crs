import { expect, test } from "@playwright/test";

test("the public landing page explains the simulator honestly", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", {
    name: /a clearer view of your digital asset incident/i
  })).toBeVisible();
  await expect(page.getByText(/no wallet connection\. no blockchain queries\. synthetic data only/i)).toBeVisible();
  await expect(page.getByText(/this is a training simulator, not a recovery service/i)).toBeVisible();
  await expect(page.getByText(/no blockchain was queried, no wallet was accessed/i)).toBeVisible();
});
