import { test, expect, type Page } from "@playwright/test";
import { signUp, navigate } from "./account";
import { API } from "../app/api";

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
async function capture(page: Page, name: string) {
  if (process.env.CAPTURE_README) {
    await page.mouse.move(0, 0);
    await page.screenshot({ path: "../docs/" + name + ".png", fullPage: true });
  }
}

test("commands, filters, preferences and responsive navigation", async ({ page }) => {
  await signUp(page);
  const desktop = test.info().project.name === "desktop";
  await expect(page.getByRole("heading",{name:"System health"})).toBeVisible();
  if(process.env.CAPTURE_RELEASE)await page.screenshot({path:"../docs/system-"+test.info().project.name+".png",fullPage:true});
  if (desktop) {
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await page.getByRole("button", { name: "Expand sidebar" }).click();
  }
  await navigate(page, "Career Intelligence");
  await page.getByRole("button", { name: "Save opportunity" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Job title").fill("Test role");
  await dialog.getByLabel("Company").fill("Test company");
  await dialog.getByLabel("Location").fill("Remote");
  await dialog.getByLabel("Original job URL").fill("https://example.com/fixture");
  await dialog.getByRole("button", { name: "Save opportunity" }).click();
  await expect(page.getByText(/Test role · Test company/)).toBeVisible();
  await page.getByLabel("Work mode").selectOption("Hybrid");
  await expect(page.getByText("No matching opportunities.")).toBeVisible();
  await page.getByLabel("Global search").fill("Test role");
  await page.getByRole("button", { name: "Test role jobs" }).click();
  await expect(dialog.getByLabel("Job title")).toHaveValue("Test role");
  await page.keyboard.press("Escape");
  await navigate(page, "RBI Intelligence");
  await page.getByRole("button", { name: "Add reference" }).click();
  await dialog.getByLabel("Title").fill("Test note");
  await dialog.getByLabel("Source or filename").fill("Practice file");
  await dialog.getByLabel("Type").selectOption("AI analysis");
  await dialog.getByRole("button", { name: "Save reference" }).click();
  await expect(page.getByText("AI analysis · unverified")).toBeVisible();
  await navigate(page, "Research Library");
  await expect(page.getByText(/Test note/)).toBeVisible();
  await navigate(page, "Developer Intelligence");
  await expect(page.getByText(/GitHub disconnected/)).toBeVisible();
  await page.getByRole("button", { name: "Add project" }).click();
  await dialog.getByLabel("Title").fill("Test portfolio");
  await dialog.getByLabel("Completion (%)").fill("30");
  await dialog.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByText("Test portfolio · 30%")).toBeVisible();
  await page.getByRole("button", { name: "Edit Test portfolio" }).click();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await dialog.getByRole("button", { name: "Confirm deletion" }).click();
  await expect(page.getByText(/Add a project to record/)).toBeVisible();
  await navigate(page, "Inbox");
  await expect(page.getByText(/Gmail disconnected/)).toBeVisible();
  await navigate(page, "Calendar");
  await page.getByRole("button", { name: "Day", exact: true }).click();
  await expect(page.locator(".day")).toHaveCount(1);
  await page.getByRole("button", { name: "Week", exact: true }).click();
  await expect(page.locator(".day")).toHaveCount(7);
  await navigate(page, "Settings");
  await page.getByLabel("Allow optional model routing").uncheck();
  await page.getByRole("button",{name:"Save permissions"}).click();
  await expect(page.getByText("Permissions saved.")).toBeVisible();
  await page.getByLabel("Daily study target").fill("90");
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByText("Preferences saved.")).toBeVisible();
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(page.locator(".center.light")).toBeVisible();
  await page.reload();
  await expect(page.locator(".center.light")).toBeVisible();
  await expect(page.getByLabel("Daily study target")).toHaveValue("90");
  await expect(page.getByLabel("Allow optional model routing")).not.toBeChecked();
  if (desktop) await page.setViewportSize({ width: 820, height: 1080 });
  for (const name of [
    "Audit Logs",
    "Assistant",
    "Approvals",
    "Calendar",
    "Inbox",
    "Research Library",
    "Developer Intelligence",
    "RBI Intelligence",
    "GATE Preparation",
    "Career Intelligence",
    "Tasks",
    "Settings",
    "Overview",
  ]) {
    await navigate(page, name);
    await fits(page);
  }
});

test("study validation, persisted history, task deadlines and briefing", async ({ page }) => {
  await signUp(page);
  await navigate(page, "GATE Preparation");
  await page.getByRole("button", { name: "Add study entry" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Topic or session name").fill("Index structures");
  await dialog.getByLabel("Subject").fill("DBMS");
  await dialog.getByLabel("Entry type").selectOption("Mock");
  await dialog.getByLabel("Minutes").fill("45");
  await dialog.getByLabel("Completed").check();
  await dialog.getByLabel("Correct answers").fill("4");
  await dialog.getByRole("button", { name: "Save study entry" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Check correct answers");
  await dialog.getByLabel("Questions attempted").fill("10");
  await dialog.getByRole("button", { name: "Save study entry" }).click();
  await expect(page.getByText("4/10 · 40%")).toBeVisible();
  await page.reload();
  await expect(page.getByText("4/10 · 40%")).toBeVisible();

  if (process.env.CAPTURE_README) {
    // Only the isolated browser database receives these screenshot fixtures.
    const headers = { "X-Nexus-Request": "1" };
    const { today } = await (await page.request.get(API + "/dashboard", { headers })).json();
    function date(delta: number) {
      return new Date(Date.parse(today) + delta * 86400000).toISOString().slice(0, 10);
    }
    for (const [i, minutes] of [24, 50, 32, 75, 40, 63].entries()) {
      const response = await page.request.post(API + "/dashboard/study", {
        headers,
        data: {
          day: date(i - 6),
          title: ["Graphs", "Sorting", "Recursion", "Joins", "Transactions", "Normal forms"][i],
          subject: i < 3 ? "Algorithms" : "DBMS",
          completed: true,
          kind: "Topic",
          minutes,
        },
      });
      expect(response.ok()).toBeTruthy();
    }
    for (const [title, category, delta] of [
      ["Review database indexes", "GATE", 0],
      ["Update portfolio notes", "Development", 0],
      ["Prepare interview questions", "Career", 1],
      ["Organize reading list", "Research", 2],
    ] as const) {
      expect(
        (
          await page.request.post(API + "/tasks", {
            headers,
            data: { title, category, due_date: date(delta) },
          })
        ).ok(),
      ).toBeTruthy();
    }
    await page.reload();
    await expect(page.getByText("3/3 topics")).toHaveCount(2);
    if (test.info().project.name === "desktop") await capture(page, "study");
  }
  await navigate(page, "Overview");
  await expect(page.getByRole("button", { name: /Study minutes.*45/ })).toBeVisible();
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await dialog.getByLabel("Title").fill("Practice SQL queries");
  await dialog.getByLabel("Category").selectOption("GATE");
  await dialog.getByRole("button", { name: "Save task" }).click();
  await expect(page.getByRole("checkbox", { name: /Practice SQL queries/ })).toBeVisible();
  await fits(page);
  await capture(page, test.info().project.name === "desktop" ? "command-center" : "mobile");
  await page.getByRole("button", { name: "Notifications" }).click();
  await page
    .locator(".popover")
    .getByText(/Practice SQL queries/)
    .click();
  await expect(page.getByRole("heading", { name: "Calendar", exact: true })).toBeVisible();
  await expect(page.locator(".day.today")).toContainText("Practice SQL queries");
  if (test.info().project.name === "desktop" && process.env.CAPTURE_README) {
    await page.setViewportSize({ width: 820, height: 1080 });
    await capture(page, "calendar");
  }
});

test("loading, service error and retry", async ({ page }) => {
  await signUp(page);
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    "**/v1/dashboard",
    async (route) => {
      await gate;
      await route.fulfill({ status: 503, json: { detail: "Service temporarily unavailable." } });
    },
    { times: 1 },
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("status")).toContainText("Loading command center");
  release();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Service temporarily unavailable.",
  );
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("No open priorities for today.")).toBeVisible();
});
