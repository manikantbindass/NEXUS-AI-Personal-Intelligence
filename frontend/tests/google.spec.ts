import { expect, test } from "@playwright/test";
import { signUp, navigate } from "./account";

test("Google setup and inert mail rendering on an isolated account", async ({ page }) => {
  await signUp(page);
  await navigate(page, "Inbox");
  await expect(page.getByText(/Gmail disconnected/)).toBeVisible();
  await page.getByRole("button", { name: "Google settings" }).click();
  await expect(page.getByRole("heading", { name: "Google workspace" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Connect Google" })).toBeVisible();
  if (process.env.CAPTURE_GOOGLE)
    await page.screenshot({ path: "../docs/google-setup-" + test.info().project.name + ".png" });
  await page.goto("/google-return?google=denied");
  await expect(page.getByText("Google access was declined.")).toBeVisible();
  await expect(page).toHaveURL(/google=denied#settings$/);
  const event = {
    id: "demo",
    title: "Interview · test fixture",
    start: "2030-01-02T09:00:00+05:30",
    end: "2030-01-02T10:00:00+05:30",
    location: "Online",
    conflict: true,
    all_day: false,
  };
  const google = {
    configured: true,
    connected: true,
    email: "fixture@example.com",
    synced: event.start,
    preferences: { timezone: "Asia/Kolkata", interval: 0, start: 7, end: 21, briefing_time: "07:00" },
    permissions: [],
    slots: [],
    events: [event],
    calendar_current: true,
    reviews: [
      {
        id: "1",
        status: "pending",
        account: "fixture@example.com",
        expires: event.end,
        details: {
          action: "send",
          recipient: "fixture@example.com",
          subject: "Interview",
          body: "Sample text",
        },
      },
    ],
  };
  await page.route("**/v1/dashboard", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), google } });
  });
  const message = {
    id: "sample",
    sender: "fixture@example.com",
    recipient: "me@example.com",
    category: "Interviews",
    subject: "Test invitation",
    important: true,
    unread: true,
    received: event.start,
    summary: "<script>inert()</script>",
    fields: { company: "Fixture" },
    agent: "Career",
    suggestion: "Review details",
    action: "Check date",
  };
  await page.route("**/v1/google/mail?*", (r) => r.fulfill({ json: { items: [message] } }));
  await page.reload();
  await navigate(page, "Inbox");
  await page.getByText("Test invitation", { exact: true }).click();
  await expect(page.getByText("<script>inert()</script>")).toBeVisible();
  await expect(page.getByText("Grant Gmail send permission")).toBeVisible();
  await expect(page.getByText("Approve and send")).toHaveCount(0);
  await page.getByPlaceholder("Search email summaries").fill("No results");
  await expect(page.getByText("No matching messages.")).toBeVisible();
  await navigate(page, "Calendar");
  await expect(page.getByText("Interview · test fixture")).toBeVisible();
  await expect(page.getByText("Conflict", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Prepare event for review" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
