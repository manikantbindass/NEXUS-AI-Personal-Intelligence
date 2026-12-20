import { test, expect } from "@playwright/test";
import { navigate, signUp } from "./account";
test("review a private resume, track a role and evaluate practice", async ({ page }) => {
  await signUp(page);
  await navigate(page, "Career Intelligence");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Resumes").click();
  await page.getByLabel("Resume file").setInputFiles({
    name: "fixture.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Summary\nExample profile for testing only\nSkills\nPython, SQL\nEducation\nBachelor\nProjects\nPython and SQL coursework",
    ),
  });
  await button("Upload resume").click();
  await expect(button("Confirm and use resume")).toBeVisible({ timeout: 20000 });
  await button("Confirm and use resume").click();
  await expect(page.getByText("Profile confirmed. Matches updated.")).toBeVisible();
  await button("Save opportunity").click();
  const dialog = page.getByRole("dialog");
  for (const [label, value] of [
    ["Job title", "Junior Backend Developer"],
    ["Company", "Example · test fixture"],
    ["Location", "India"],
    ["Original job URL", "https://example.org/fixture"],
    ["Required skills", "Python, SQL"],
  ])
    await dialog.getByLabel(label).fill(value);
  await dialog.getByRole("button", { name: "Save opportunity" }).click();
  await button("Matching").click();
  const card = page.locator(".career-heading").first();
  await card.click();
  await expect(page.getByText(/Matched · python, sql/)).toBeVisible();
  await button("Shortlist").click();
  await expect(page.locator(".career-role .chip", { hasText: "Shortlisted" })).toBeVisible();
  await expect(page.getByText(/Using your confirmed resume/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  if (process.env.CAPTURE_CAREER)
    await page.screenshot({ path: "../docs/career-" + test.info().project.name + ".png" });
  await button("Interview practice").click();
  await card.click();
  await page.getByLabel("Practice answer").fill("First use a set. Then test repeated inputs.");
  await button("Evaluate answer").click();
  await expect(page.getByText(/concepts mentioned/)).toBeVisible();
  await button("Reports").click();
  await button("Generate weekly").click();
  await expect(page.getByText(/first seen · 1 tracked/)).toBeVisible();
  await expect(page.getByText(/No boards configured when this report/)).toBeVisible();
  await navigate(page, "Settings");
  await page.getByLabel("Learning interests").fill("Rust");
  await button("Add board").click();
  await page.getByLabel("Board slug").fill("fixture");
  await page.getByLabel("Employer", { exact: true }).fill("Example test fixture");
  await button("Save career settings").click();
  await expect(page.getByText("Career preferences saved.")).toBeVisible();
  await navigate(page, "Career Intelligence");
  await button("Reports").click();
  await button("Generate daily").click();
  await expect(page.getByText(/Incomplete coverage/)).toBeVisible();
  await expect(page.getByText("greenhouse:fixture · Not checked")).toBeVisible();
});
