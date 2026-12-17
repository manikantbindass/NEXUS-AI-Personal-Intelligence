import { test, expect } from "@playwright/test";
import { signUp, navigate } from "./account";

test("RBI research, policy comparisons, writing and cited reports", async ({ page }) => {
  await signUp(page);
  await navigate(page, "RBI Intelligence");
  const app = page.locator(".finance");
  const button = (name: string) => app.getByRole("button", { name, exact: true });
  await button("Load reviewed publications").click();
  await expect(app.getByText("Repo · Decision")).toBeVisible();
  await expect(app.getByText("6.00 %").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await expect(button("Manage sources")).toBeEnabled();
  if (process.env.CAPTURE_RBI)
    await page.screenshot({ path: "../docs/rbi-" + test.info().project.name + ".png" });
  await button("Monetary policy").click();
  await expect(app.getByText("SDF · Decision")).toBeVisible();
  await app.locator(".fi-document summary").filter({ hasText: "2026-12-04" }).first().click();
  await button("Write an answer").click();
  await app
    .getByLabel("Written response")
    .fill("RBI changed policy because price pressures increased.\nOverall, borrowers may see a reset.");
  await button("Check answer").click();
  await app
    .locator("summary")
    .filter({ hasText: /Writing · / })
    .first()
    .click();
  await expect(app.getByText("Factual accuracy", { exact: true })).toBeVisible();
  await button("Briefings").click();
  await app.getByLabel("Through").fill("2026-12-04");
  await button("Generate briefing").click();
  await expect(app.getByText("Report saved.")).toBeVisible();
  await app.locator("summary").filter({ hasText: "RBI · Daily" }).first().click();
  await expect(app.getByRole("link", { name: /prid=64116/ })).toBeVisible();
});
