import { test, expect } from "@playwright/test";
import { navigate, signUp } from "./account";

test("assistant plans, saves conversations and directs reviews to the existing approval center", async ({
  page,
}) => {
  await signUp(page);
  await navigate(page, "Tasks");
  await page.getByLabel("Task title").fill("Review exam notes");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("checkbox", { name: "Review exam notes" }).check();
  await expect(page.getByRole("button", { name: "Review completed tasks" })).toBeVisible();
  await navigate(page, "Assistant");
  const composer = page.getByLabel("Instruction", { exact: true });
  const send = page.getByRole("button", { name: "Send", exact: true });
  const log = page.getByRole("log");
  await expect(composer).toBeEnabled();
  await expect(send).toBeDisabled();
  await composer.fill("Plan GATE revision and tomorrow's priorities");
  await send.click();
  await expect(log.getByText("completed", { exact: true })).toBeVisible({ timeout: 15000 });
  await expect(log.getByText(/minutes remaining/)).toBeVisible();
  await expect(log.getByText(/Priorities through/)).toBeVisible();
  await log.getByText("Execution plan · 2 steps").click();
  await expect(log.getByText("gate.plan", { exact: true })).toBeVisible();
  if (process.env.CAPTURE_README && test.info().project.name === "desktop") {
    await page.mouse.move(0, 0);
    await page.screenshot({ path: "../docs/assistant.png", fullPage: true });
  }
  await page.reload();
  await expect(log.getByText(/minutes remaining/)).toBeVisible();
  await composer.fill("Review completed tasks");
  await send.click();
  await expect(log.getByText(/High risk/)).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  await log.getByRole("button", { name: "Open Approvals" }).click();
  await expect(page.getByText(/Requested through the Productivity agent/)).toBeVisible();
  await page.getByText("Reject", { exact: true }).click();
  await expect(page.getByText(/· rejected/)).toBeVisible();
  await navigate(page, "Assistant");
  await expect(log.getByText(/deletion · rejected/)).toBeVisible();
  await page.getByRole("button", { name: "New conversation" }).click();
  await composer.fill("Send an email");
  await send.click();
  await expect(log.getByText("blocked", { exact: true })).toBeVisible({ timeout: 15000 });
  await expect(log.getByText(/No action was taken/)).toBeVisible();
});
