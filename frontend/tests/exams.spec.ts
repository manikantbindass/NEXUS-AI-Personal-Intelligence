import { test, expect, type Page } from "@playwright/test";
import { navigate, signUp } from "./account";
import { catalogue, findExams, regions, stages } from "../app/center/exams/catalog";

test("exam coverage, regional templates and source labels", () => {
  expect(regions).toHaveLength(36);
  expect(findExams("BPSC", "", "", "").map((e) => e.name)).toEqual(["BPSC CCE"]);
  expect(findExams("BSEB 12th", "", "", "")[0].region).toBe("Bihar");
  expect(findExams("unknownexam", "", "", "")).toHaveLength(0);
  expect(new Set(catalogue.map((e) => e.name)).size).toBe(catalogue.length);
  for (const e of catalogue) {
    expect(e.name.length).toBeLessThanOrEqual(72);
    expect(stages).toContain(e.stage);
    expect(e.topics.length).toBeLessThanOrEqual(12);
  }
  for (const region of regions) {
    expect(findExams("", "School", "School", region)).toHaveLength(7);
  }
  for (const [query, name] of [
    ["AIMS MBBS", "NEET UG"],
    ["AIIMS", "INI CET"],
    ["IAS", "UPSC Civil Services"],
    ["state pcs bihar", "BPSC CCE"],
    ["CUET-PG", "CUET PG"],
    ["ph.d.", "University PhD entrance"],
    ["JEE", "JEE Advanced"],
    ["CBSE 12th", "CBSE Class 12"],
  ]) {
    expect(findExams(query, "", "", "").map((e) => e.name)).toContain(name);
  }
  console.log(
    "Exam tracks",
    catalogue.filter((e) => !e.template).length,
    "Regional outlines",
    catalogue.filter((e) => e.template).length,
  );
});

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test("plan a state exam, record results and reopen its calendar", async ({ page }, info) => {
  test.setTimeout(75000);
  await signUp(page);
  await navigate(page, "Exam Hub");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const capture = async (name: string) => {
    if (process.env.CAPTURE_EXAMS)
      await page.screenshot({
        path: process.env.CAPTURE_EXAMS + "/exam-" + name + "-" + info.project.name + ".png",
      });
  };
  await fits(page);
  await capture("hub");
  await page.getByLabel("Search exams").fill("AIIMS");
  await button("Plan NEET UG").click();
  await expect(page.getByRole("link", { name: "NEET UG" })).toHaveAttribute(
    "href",
    "https://neet.nta.nic.in/",
  );
  await button("All exams").click();
  await button("Clear filters").click();
  await page.getByLabel("State or UT").selectOption("Bihar");
  await page.getByLabel("All fields").selectOption("Civil services");
  await expect(button("Plan UPPSC PCS")).toHaveCount(0);
  await button("Plan BPSC CCE").click();
  await expect(page.getByLabel("Exam name")).toHaveValue("BPSC CCE");
  await expect(page.getByLabel("Duration")).toHaveValue("14");
  await fits(page);
  await capture("builder");
  if (info.project.name === "phone") {
    await page.setViewportSize({ width: 320, height: 720 });
    await fits(page);
    await page.setViewportSize({ width: 375, height: 812 });
  }
  await page.getByLabel("Duration").selectOption("3");
  const save = button("Save to study calendar");
  await expect(save).toBeDisabled();
  await page.getByLabel("Topics in priority order").fill("Bihar history");
  await save.click();
  await expect(page.getByText(/BPSC CCE saved to your study calendar/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "BPSC CCE" })).toBeVisible();
  await page.getByRole("button", { name: /Bihar history/ }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Questions attempted").fill("10");
  await form.getByLabel("Correct answers").fill("4");
  await form.getByLabel("Completed").check();
  await button("Save study entry").click();
  await expect(page.getByText("40%", { exact: true })).toBeVisible();
  await expect(page.getByText(/Review below 60%/)).toBeVisible();
  await fits(page);
  await capture("log");
  await button("Open calendar").click();
  await expect(page.getByRole("button", { name: /Bihar history/ }).first()).toBeVisible();
  await navigate(page, "Exam Hub");
  await button("Explore").click();
  await page.getByLabel("Search exams").fill("BPSC");
  await button("Plan BPSC CCE").click();
  await expect(save).toBeDisabled();
  await expect(page.locator(".eh-builder").getByRole("alert")).toContainText("already has a session");
  await button("Custom exam").click();
  await page.getByLabel("Exam name").fill("विश्वविद्यालय प्रवेश परीक्षा");
  await page.getByLabel("Topics in priority order").fill("गणित, हिन्दी");
  await save.click();
  await expect(page.getByRole("heading", { name: "विश्वविद्यालय प्रवेश परीक्षा" })).toBeVisible();
  await expect(page.getByLabel("My exam").locator("option")).toHaveCount(2);
  await fits(page);
});
