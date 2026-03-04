import { expect, test } from "@playwright/test";

test("withdraw happy path", async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.clear();
  });
  await page.goto("/");

  const confirm = page.getByRole("checkbox").first();
  const amount = page.getByLabel("amount");
  await amount.click();
  await page.keyboard.type("25");
  await expect(amount).toHaveValue("25");
  await page.getByLabel("destination").fill("0xabc");
  await confirm.click();
  await expect(confirm).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("button", { name: "Submit" })).toBeEnabled();
  await page.getByRole("button", { name: "Submit" }).click();

  await expect(page.getByTestId("withdrawal-success")).toBeVisible();
  await expect(page.getByText("Status: pending")).toBeVisible();
});

test("shows network error and succeeds on retry", async ({ page }) => {
  let shouldFailFirstCreate = true;

  await page.route("**/v1/withdrawals", async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }

    if (shouldFailFirstCreate) {
      shouldFailFirstCreate = false;
      await route.abort("failed");
      return;
    }

    await route.continue();
  });

  await page.addInitScript(() => {
    window.sessionStorage.clear();
  });
  await page.goto("/");

  const amount = page.getByLabel("amount");
  const confirm = page.getByRole("checkbox").first();

  await amount.click();
  await page.keyboard.type("25");
  await page.getByLabel("destination").fill("0xabc");
  await confirm.click();
  await page.getByRole("button", { name: "Submit" }).click();

  await expect(page.getByText("Network error. Check your connection and retry.")).toBeVisible();
  await page.getByRole("button", { name: "Retry" }).click();

  await expect(page.getByTestId("withdrawal-success")).toBeVisible();
});
