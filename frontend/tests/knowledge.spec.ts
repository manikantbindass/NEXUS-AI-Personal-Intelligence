import { execFileSync } from "node:child_process";
import { test, expect } from "@playwright/test";
import { signUp, navigate } from "./account";

test("index, ask, inspect the cited PDF page and delete the source", async ({ page }) => {
  const buffer = execFileSync("python", [
    "-c",
    [
      "import pymupdf, sys",
      "doc=pymupdf.open()",
      "doc.new_page().insert_text((50,70),'Introduction to database systems')",
      "doc.new_page().insert_text((50,70),'A covering index includes all columns required by a query.')",
      "sys.stdout.buffer.write(doc.tobytes())",
    ].join("\n"),
  ]);
  await signUp(page);
  await navigate(page, "Knowledge Intelligence");
  const app = page.locator(".ki");
  const button = (name: string) => app.getByRole("button", { name, exact: true });
  await button("Collection").click();
  await app.getByLabel("Collection name").fill("Database systems");
  await button("Save collection").click();
  await expect(app.getByLabel("Knowledge collection")).not.toHaveValue("");
  await app
    .getByLabel("Choose knowledge file")
    .setInputFiles({ name: "Index design.pdf", mimeType: "application/pdf", buffer });
  await expect(app.locator(".ki-state")).toHaveText("INDEXED", { timeout: 30000 });
  await app.getByLabel("Search within Index design.pdf").check();
  await expect(app.getByText("Searching 1 selected file")).toBeVisible();
  await app.getByLabel("Ask a question").fill("What is a covering index?");
  await button("Ask").click();
  await expect(app.getByText("v1 · Page 2")).toBeVisible();
  if (process.env.NEXUS_EXPECT_PGVECTOR === "1")
    await expect(app.getByText(/Extracted passages .*pgvector/)).toBeVisible();
  await expect(app.locator("blockquote")).toContainText("all columns required");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (process.env.CAPTURE_KNOWLEDGE)
    await page.screenshot({
      fullPage: true,
      path: "../docs/knowledge-" + test.info().project.name + ".png",
    });
  await button("View source").click();
  await expect(page.getByRole("dialog").locator("mark")).toContainText("covering index");
  await button("Close preview").click();
  await app.getByText("Manage Index design.pdf").click();
  await button("Delete").click();
  await button("Confirm deletion").click();
  await expect(app.locator(".ki-file")).toHaveCount(0);
  await expect(button("Ask")).toBeDisabled();
});
