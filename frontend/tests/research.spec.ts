import { execFileSync } from "node:child_process";
import { test, expect } from "@playwright/test";
import { signUp, navigate } from "./account";

test("search a real PDF, refine keywords and clear the source", async ({ page }) => {
  const buffer = execFileSync("python", [
    "-c",
    [
      "import pymupdf, sys",
      "doc = pymupdf.open()",
      "doc.new_page().insert_text((50, 50), 'Index trees have leaves.')",
      "sys.stdout.buffer.write(doc.tobytes())",
    ].join("\n"),
  ]);
  await signUp(page);
  await navigate(page, "Research Library");
  const submit = page.getByRole("button", { name: "Search document" });
  await expect(submit).toBeDisabled();
  if (process.env.CAPTURE_README && test.info().project.name === "desktop") {
    await page.screenshot({ path: "../docs/research-library.png" });
  }
  await page
    .getByLabel("Choose PDF")
    .setInputFiles({ name: "Notes.pdf", mimeType: "application/pdf", buffer });
  await page.getByLabel("Search terms").fill("index trees");
  let resume: () => void = () => {};
  const waitForIndicator = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route(
    "**/v1/research/search",
    async (route) => {
      await waitForIndicator;
      await route.continue();
    },
    { times: 1 },
  );
  await submit.click();
  await expect(page.getByRole("button", { name: "Research agent searching PDF" })).toBeVisible();
  resume();
  await expect(page.getByText("Index trees have leaves.")).toBeVisible({ timeout: 25000 });
  await expect(page.getByRole("button", { name: "Agent availability" })).toBeVisible();
  await expect(page.getByText("Page 1", { exact: true })).toBeVisible();
  await expect(page.getByText("2 of 2 terms matched")).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  await page.getByLabel("Search terms").fill("banking");
  await submit.click();
  await expect(page.getByText("No matching passages")).toBeVisible();
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(submit).toBeDisabled();
  await expect(page.getByText("Find the source")).toBeVisible();
});

test("show an error for a renamed file", async ({ page }) => {
  await signUp(page);
  await navigate(page, "Research Library");
  await page.getByLabel("Choose PDF").setInputFiles({
    name: "wrong.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("invalid"),
  });
  await page.getByLabel("Search terms").fill("index");
  await page.getByRole("button", { name: "Search document" }).click();
  await expect(page.locator("form").getByRole("alert")).toHaveText("This file has no PDF header.");
});
