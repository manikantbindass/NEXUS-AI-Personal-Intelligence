import { test, expect } from "@playwright/test";
import { navigate, signUp } from "./account";

test("workflow editor, approval checkpoint, report and inbox", async ({ page }, info) => {
  test.setTimeout(60000);
  await signUp(page);
  await navigate(page, "Workflows");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const capture = async (name: string) => {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
    if (process.env.CAPTURE_WORKFLOWS)
      await page.screenshot({
        path: "../docs/workflows-" + name + "-" + info.project.name + ".png",
        fullPage: true,
      });
  };
  await expect(page.getByText("Sunday weekly review", { exact: true })).toBeVisible();
  await capture("library");
  await button("New workflow").click();
  await page.getByLabel("Workflow name").fill("Study follow-up");
  await page
    .getByLabel("Purpose and reason")
    .fill("Review pending study topics after checking activity.");
  await button("Add step").click();
  await page.getByLabel("Operation 2").selectOption("task");
  await page.getByLabel("Proposed task title").fill("Review study notes");
  await capture("builder");
  await button("Save draft").click();
  await button("Activate").click();
  await button("Pause").click();
  await button("Resume").click();
  await button("Run now").click();
  await expect(button("Review in Approvals")).toBeVisible({ timeout: 18000 });
  await button("Review in Approvals").click();
  await expect(page.getByText("Review study notes", { exact: true })).toBeVisible();
  await button("Approve this step").click();
  await expect(page.getByText("No workflow decisions waiting.")).toBeVisible();
  await navigate(page, "Workflows");
  await button("Runs").click();
  await page.getByRole("button", { name: /Study follow-up · v1/ }).click();
  await expect(page.getByText("Saved report", { exact: true })).toBeVisible({ timeout: 18000 });
  await page
    .getByRole("button", { name: /^Notifications/ })
    .last()
    .click();
  await expect(page.getByText("Study follow-up · report ready")).toBeVisible();
  await button("Mark read").first().click();
  await expect(button("Mark unread")).toBeVisible();
  await navigate(page, "Tasks");
  await expect(page.getByText("Review study notes", { exact: true })).toBeVisible();
});
