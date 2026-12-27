// Run against a hosted-mode production build on loopback. No provider requests.
import { spawn } from "node:child_process";
import { strict as assert } from "node:assert";
import { chromium } from "@playwright/test";
import { readdir, readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";

const root = "http://127.0.0.1:3107";
const proc = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3107"],
  { windowsHide: true, stdio: "inherit" },
);
let browser;
try {
  let ready = false;
  for (let i = 0; i < 40; i++) {
    if (proc.exitCode !== null) throw Error("Frontend failed to start");
    const response = await fetch(root + "/login").catch(() => null);
    if (response?.ok) {
      ready = true;
      break;
    }
    await sleep(500);
  }
  assert(ready);
  const responses = await Promise.all([fetch(root + "/login"), fetch(root + "/login")]);
  const policies = responses.map((r) => r.headers.get("content-security-policy"));
  assert.match(policies[0], /script-src 'self' 'nonce-/);
  assert.notEqual(policies[0], policies[1]);
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  const page = await browser.newPage();
  // This loopback test runs Next alone with no API or external identity broker.
  await page.route("**/v1/auth/identity", (route) => route.fulfill({ json: { enabled: [] } }));
  const errors = [];
  page.on("pageerror", () => errors.push("script"));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console");
  });
  // App Router can stream a redirect after sending the initial 200.
  await page.goto(root);
  await page.waitForURL(root + "/login", { timeout: 8000 });
  await page.waitForSelector("button.submit:enabled", { timeout: 8000 });
  assert.equal(await page.getByText("New here?", { exact: false }).count(), 0);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [1440, 900],
    [900, 850],
    [390, 844],
    [320, 760],
  ]) {
    await page.setViewportSize({ width, height });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.equal(await page.locator("#pricing article").count(), 3);
    assert.equal(await page.locator(".nl-login input").count(), 2);
    if (process.env.NEXUS_CAPTURE) {
      await page.screenshot({ path: "../.venv/release/login-" + width + ".png" });
    }
  }
  await page.getByRole("button", { name: "Try free for 7 days" }).click();
  assert.ok(await page.getByLabel("Display name").isVisible());
  assert.equal(await page.locator('input[type="password"]').getAttribute("minlength"), "12");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.locator("#faq button").nth(1).click();
  assert.ok(await page.locator("#question-1").isVisible());
  await page.setViewportSize({ width: 1280, height: 800 });
  if (process.env.NEXUS_CAPTURE) {
    await page.getByText("Watch the tour", { exact: false }).click();
    await page.waitForFunction(() => document.querySelector("video")?.currentTime > 0.2, null, {
      timeout: 5000,
    });
    assert.equal(await page.locator("video").evaluate((v) => Math.round(v.duration)), 18);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Login navigation duration (ms)",
    await page.evaluate(() => Math.round(performance.getEntriesByType("navigation")[0].duration)),
  );
  for (const file of await readdir(".next/static", { recursive: true })) {
    if (!file.endsWith(".js")) continue;
    const content = await readFile(".next/static/" + file, "utf8");
    // Setup instructions can mention variable names. Check actual test values.
    for (const blocked of ["127.0.0.1:8015", "server-only-nexus-canary", "http://api:8015"])
      assert.equal(content.includes(blocked), false, "Unexpected server-only value in client code");
  }
  console.log("Hosted frontend loopback smoke checks passed");
} finally {
  await browser?.close();
  proc.kill();
}
