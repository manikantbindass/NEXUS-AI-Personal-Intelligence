import { test, expect } from "@playwright/test";
import { signUp, navigate } from "./account";

test("Developer workspace with simulated GitHub responses", async ({ page }, info) => {
  await signUp(page);
  const repo = {
    id: "fixture",
    name: "sample-lab/atlas",
    phase: "Private beta",
    blocker: "",
    monitored: true,
    synced: "2026-12-17T09:10:00Z",
    problem: "",
  };
  const profile = {
    description: "A searchable notebook for field observations.",
    branch: "main",
    activity: repo.synced,
    readme: "Atlas notebook",
    languages: ["TypeScript", "Python"],
    paths: ["backend", "frontend"],
    architecture: "backend · frontend · docs",
    stack: ["Next.js", "FastAPI"],
    roadmap: [
      "Investigate the failing indexing test before release.",
      "Triage #22 · Preserve filters on refresh.",
      "Add setup instructions to the README.",
    ],
    gaps: ["Setup"],
    unfinished: [],
    branches: ["main", "notebook"],
    tags: ["v0.8.2"],
    contributors: ["sample-lab"],
    releases: ["v0.8.2"],
    unavailable: [],
    created: repo.synced,
    commits: [{ title: "Improve notebook filters", sha: "aa614ff", date: repo.synced }],
    deployments: [],
    alerts: [],
  };
  const detail = {
    ...repo,
    snapshot: [profile],
    milestone: [{ id_local: "1", title: "Notebook search", done: true }],
    issue: [
      {
        number: 22,
        title: "Preserve filters on refresh",
        category: "bug",
        priority: "Medium",
        duplicates: [],
        paths: ["frontend"],
        solution: "Check filter state.",
      },
    ],
    pull: [{ number: 4, title: "Improve indexing", draft: false, head: "a1234567" }],
    review: [
      {
        number: 4,
        sha: "a1234567",
        files: 1,
        total: 1,
        findings: [
          {
            file: "index.py",
            line: 12,
            severity: "Medium",
            evidence: "Discarded exception",
            reason: "Review error handling.",
          },
        ],
      },
    ],
    run: [
      {
        id: 7,
        name: "Index tests",
        branch: "main",
        status: "failure",
        seconds: 48,
        reason: "An assertion differed from its expected value.",
      },
    ],
    alert: [
      {
        id_local: "1",
        message: "Failed workflow · Index tests",
        unread: true,
        created: repo.synced,
      },
    ],
    tasks: [
      {
        id: "test",
        goal: "Check indexing",
        status: "pending",
        digest: "a",
        expires: repo.synced,
        prompt: "Check the index.",
        report: "",
        created: repo.synced,
      },
    ],
  };
  await page.route("**/v1/github**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const data = path.endsWith("/github")
      ? { login: "simulated-account", configured: true, repositories: [repo] }
      : detail;
    await route.fulfill({
      status: 200,
      json: data,
      headers: {
        "Access-Control-Allow-Origin": "http://127.0.0.1:3001",
        "Access-Control-Allow-Credentials": "true",
      },
    });
  });
  await navigate(page, "Developer Intelligence");
  const hub = page.locator(".dev-hub");
  await expect(hub.getByText("Repository profile")).toBeVisible();
  async function fits() {
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBeTruthy();
  }
  await fits();
  if (process.env.CAPTURE_DEVELOPER)
    await page.screenshot({
      fullPage: true,
      path: "../docs/developer-" + info.project.name + ".png",
    });
  for (const [tab, content] of [
    ["Project", "Notebook search"],
    ["Reviews", "Discarded exception"],
    ["Actions", "expected value"],
    ["Codex", "Approve handoff"],
    ["Alerts", "Failed workflow"],
  ]) {
    await hub
      .getByRole("button", { name: new RegExp("^" + tab) })
      .first()
      .click();
    await expect(hub.getByText(new RegExp(content)).first()).toBeVisible();
    await fits();
  }
  await hub.getByRole("button", { name: "Disconnect", exact: true }).click();
  await expect(hub.getByText("Confirm removal")).toBeVisible();
  await hub.getByText("Cancel").click();
});
