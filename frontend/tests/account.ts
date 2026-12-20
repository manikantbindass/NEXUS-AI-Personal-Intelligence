import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

export async function signUp(page: Page) {
  const email = randomBytes(12).toString("hex") + "@example.com";
  const password = randomBytes(24).toString("hex");
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  if (process.env.CAPTURE_README && test.info().project.name === "desktop") {
    await page.screenshot({ path: "../docs/sign-in.png" });
  }
  await page.getByRole("button", {name:"New here? Create an account"}).click();
  await page.getByLabel("Display name").fill("Reader");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", {name:"Create account", exact:true}).click();
  await expect(page.getByRole("heading",{name:"Research Library"})).toBeVisible();
  return {email, password};
}
