import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

export async function signUp(page: Page) {
  const email = randomBytes(12).toString("hex") + "@example.com";
  const password = randomBytes(24).toString("hex");
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("button", { name: "New here? Create an account" })).toBeEnabled();
  if (
    process.env.CAPTURE_README &&
    test.info().project.name === "desktop" &&
    test.info().title.startsWith("account,")
  ) {
    await page.screenshot({ path: "../docs/sign-in.png" });
  }
  await page.getByRole("button", { name: "New here? Create an account" }).click();
  await page.getByLabel("Display name").fill("Reader");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /Good (morning|afternoon|evening), Reader/ }),
  ).toBeVisible();
  return { email, password };
}

export async function navigate(page: Page, name: string) {
  const menu = page.getByRole("button", { name: "Open navigation" });
  await expect(page.locator(".center")).toBeVisible();
  if (await menu.isVisible()) await menu.click();
  const entry = page
    .getByRole("navigation", { name: "Workspace" })
    .getByRole("button", { name, exact: true });
  await entry.click();
  await expect(page.locator("nav [aria-current=page]")).toHaveAttribute("aria-label", name);
  await expect(page.locator("#content h1:visible").first()).toBeVisible();
}
