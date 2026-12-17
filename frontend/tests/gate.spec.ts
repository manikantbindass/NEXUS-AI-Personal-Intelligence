import { test, expect } from "@playwright/test";
import { navigate, signUp } from "./account";

test("GATE profile, autosave, interrupted exam and review", async ({ page }) => {
  await signUp(page);
  await navigate(page, "GATE Preparation");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Set up GATE").click();
  await page.getByLabel("Exam year").fill("2027");
  await page.getByLabel("Paper code").fill("CS");
  await button("Save and use profile").click();
  await button("Planner").click();
  await page.getByLabel("Focus subject").selectOption("General Aptitude");
  await button("Build plan").click();
  await expect(button("Add block").first()).toBeVisible();
  await button("Tutor").click();
  await page.getByRole("combobox", { name: "Lesson" }).selectOption("Trees");
  await page.getByLabel("Question or follow-up").fill("Explain the formula");
  await button("Ask tutor").click();
  await expect(page.locator(".gate-card pre")).toContainText("edges = vertices");
  await button("Syllabus").click();
  await page.getByLabel("Search syllabus").fill("Trees");
  await page
    .locator(".gate summary")
    .filter({ hasText: /^Trees ·/ })
    .click();
  await button("Forgotten").click();
  await expect(page.getByText(/Recall · 0 of 1/)).toBeVisible();
  await page.locator(".gate .career-nav").getByRole("button", { name: "Overview" }).click();
  await expect(page.getByText("Low confidence", { exact: false }).first()).toBeVisible();
  if (process.env.CAPTURE_GATE && test.info().project.name === "desktop") {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: "../docs/gate-overview.png" });
  }
  await button("Practice").click();
  await page.getByLabel("Question count").fill("2");
  await page.getByLabel("Question type").selectOption("MCQ");
  await button("Start practice").click();
  const choice = page.locator(".gate-options button").first();
  await choice.click();
  await expect(choice).toHaveAttribute("aria-pressed", "true");
  await button("Mark for review").click();
  await expect(button("Unmark review")).toBeVisible();
  await page.reload();
  await navigate(page, "GATE Preparation");
  await expect(choice).toHaveAttribute("aria-pressed", "true");
  await expect(button("Unmark review")).toBeVisible();
  await expect(page.locator(".gate-palette button")).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  if (process.env.CAPTURE_GATE)
    await page.screenshot({ path: "../docs/gate-" + test.info().project.name + ".png", fullPage: true });
  page.once("dialog", (d) => d.accept());
  await button("Submit test").click();
  await expect(page.getByText(/1 unanswered · .*seconds/)).toBeVisible();
  await button("Close results").click();
  await button("Generate daily report").click();
  await expect(page.getByText(/GATE.*daily/i).first()).toBeVisible();
});
