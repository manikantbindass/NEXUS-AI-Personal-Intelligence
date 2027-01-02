import { test, expect, type Page } from "@playwright/test";
import { navigate, signUp } from "./account";
import { catalogue, findExams, regions, stages } from "../app/center/exams/catalog";
import { countries } from "../app/center/exams/countries";
import { reviewedMaterial } from "../app/center/exams/reviewed";
import { guideFor } from "../app/center/exams/guides";

test("country, institution and curriculum filters distinguish templates from named routes", () => {
  expect(new Set(countries).size).toBe(250);
  for (const country of countries) {
    const entries = findExams("", "", "", "", country);
    expect(entries.some((e) => e.template)).toBeTruthy();
    expect(entries.every((e) => (e.country ?? "IN") === country || e.country === "INT")).toBeTruthy();
  }
  for (const [scope, query, expected] of [
    ["CN", "高考", "Gaokao"],
    ["US", "SAT", "SAT"],
    ["EUROPE", "Abitur", "Abitur"],
    ["WORLD", "TOLC", "TOLC-I"],
    ["IN", "UP PCS J", "UP PCS J"],
    ["IN", "GATE CS", "GATE CS"],
    ["IN", "IBPS SO", "IBPS SO Law Officer"],
    ["IN", "PSU", "NTPC · GATE route"],
    ["IN", "JAIIB", "JAIIB"],
    ["IN", "CLAT", "CLAT UG"],
  ]) {
    expect(findExams(query, "", "", "", scope).map((e) => e.name)).toContain(expected);
  }
  expect(findExams("Gaokao", "", "", "", "US")).toHaveLength(0);
  expect(findExams("", "", "", "", "GB", "University of Cambridge").map((e) => e.name)).toEqual([
    "STEP Mathematics",
  ]);
  const gate = catalogue.filter((e) => e.institution === "GATE");
  expect(gate.filter((e) => e.name !== "GATE TF")).toHaveLength(30);
  const byName = (name: string) => guideFor(catalogue.find((e) => e.name === name)!);
  expect(byName("GATE RA")?.url).toContain("RA_GATE2027_Syllabus.pdf");
  expect(byName("GATE TF")?.url).toContain("XE9_GATE2027_Syllabus.pdf");
  expect(byName("GATE XE")?.sections).toHaveLength(11);
  expect(byName("JEE Main")?.url).toContain("syllabus-2027");
  expect(guideFor({ ...catalogue[0], name: "JEE Main", personal: true })).toBeUndefined();
  expect(guideFor({ ...catalogue[0], name: "JEE Main", template: true })).toBeUndefined();
  for (const exam of catalogue) {
    const guide = guideFor(exam);
    if (guide) expect(guide.url).toMatch(/^https:\/\//);
  }
  console.log(
    "Named India",
    catalogue.filter((e) => !e.country && !e.template).length,
    "International",
    catalogue.filter((e) => e.country).length,
    "Europe",
    findExams("", "", "", "", "EUROPE").filter((e) => e.country !== "INT").length,
  );
});

test("reviewed sources distinguish syllabus documents, guides and discovery links", () => {
  const named = catalogue.filter((e) => !e.template);
  const reviewed = named.filter((e) => reviewedMaterial(e.name));
  expect(reviewed).toHaveLength(311);
  for (const name of [
    "Baccalauréat Algeria",
    "Baccalauréat Morocco",
    "Baccalauréat Tunisia",
    "DZI Bulgaria",
    "Esame di maturità",
    "Ethiopian university entrance",
    "IMAT",
    "Konkur",
    "PFC recruitment",
    "REC recruitment",
    "SPM",
    "Thanaweya Amma",
    "ZIMSEC A Level",
    "Érettségi",
  ]) {
    const entry = reviewedMaterial(name);
    expect(entry?.url).toMatch(/^https:\/\//);
    expect(entry?.note).toBeTruthy();
    for (const link of entry?.sections ?? []) expect(new URL(link.url).protocol).toBe("https:");
  }
  expect(named).toHaveLength(580);
  for (const exam of named) {
    const guide = guideFor(exam)!;
    for (const link of [guide, ...(guide.sections ?? [])]) {
      const url = new URL(link.url);
      expect(url.protocol).toBe("https:");
      expect(url.username + url.password + url.port).toBe("");
    }
    if (exam.name.endsWith("· GATE route")) {
      expect(guide.url).toBe("https://gate2027.iitm.ac.in/exam_papers_and_syllabus");
      expect(guide.sections?.[0].url).toBe("https://gate2027.iitm.ac.in/opportunities");
    }
  }
  expect(findExams("کنکور", "", "", "", "IR").map((e) => e.name)).toContain("Konkur");
  expect(reviewedMaterial("REET")?.sections).toHaveLength(5);
  expect(reviewedMaterial("OPSC OCS")?.url).toContain("OCS26_Syllabus.pdf");
  for (const exam of reviewed) {
    const review = reviewedMaterial(exam.name)!;
    const guide = guideFor(exam);
    expect(review.label.trim()).toBeTruthy();
    expect(guide?.url).toBe(review.url);
    expect(guide?.label).toBe(review.label);
    expect(guideFor({ ...exam, personal: true })).toBeUndefined();
    expect(guideFor({ ...exam, template: true })).toBeUndefined();
  }
  for (const name of [
    "RRB NTPC",
    "RRB JE",
    "Railway Group D",
    "RRB ALP",
    "MPSC Rajyaseva",
    "BITSAT",
    "NEST",
    "PLAB 1",
    "KCSE",
    "CSS Pakistan",
    "NID DAT MDes",
    "NID DAT BDes",
    "KEAM",
    "HPPSC HPAS",
    "STPM",
    "MDCAT",
    "Saber 11",
  ])
    expect(reviewedMaterial(name)?.url).toBeTruthy();
  expect(reviewedMaterial("RRB NTPC")?.kind).toBe("Authority directory");
  expect(reviewedMaterial("Sri Lanka GCE Advanced Level")?.sections).toHaveLength(2);
  expect(reviewedMaterial("NEST")?.url).toContain("NEST2027_Syllabus.pdf");
});

test("show the source scope separately from the editable practice outline", async ({ page }) => {
  await signUp(page);
  await navigate(page, "Exam Hub");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const open = async (name: string) => {
    await page.getByLabel("Search exams", { exact: true }).fill(name);
    await button("Plan " + name).click();
  };
  const panel = page.locator(".eh-syllabus");
  await open("REET");
  await panel.locator("summary").click();
  await expect(panel.locator("details a")).toHaveCount(5);
  await fits(page);
  await button("All exams").click();
  await open("NEST");
  await expect(panel.locator(".eh-badge")).toHaveText("Syllabus");
  await expect(panel.getByRole("link", { name: /NEST/ })).toHaveAttribute("href", /NEST2027_Syllabus/);
  await fits(page);
  await button("All exams").click();
  await button("International").click();
  await open("Saber 11");
  await expect(panel.getByText("Social studies and citizenship")).toBeVisible();
  await expect(panel.getByRole("link", { name: /ICFES/ })).toHaveAttribute(
    "href",
    /guia-orientacion-saber-11/,
  );
  await expect(panel.getByText(/Direct access may be restricted/)).toBeVisible();
  await button("All exams").click();
  await open("Konkur");
  await expect(panel).toContainText("Direct access may be restricted");
  await expect(panel).toContainText("Grade 12 (1405)");
  await expect(panel.getByRole("link", { name: /Sanjesh · Konkur 1406/ })).toHaveAttribute(
    "href",
    /^https:\/\/www\.sanjesh\.org\/_sanjesh\/documents\/[^/]+14061406\.pdf$/,
  );
  await fits(page);
});

test("browse international syllabi, remember country and reopen a private institution outline", async ({
  page,
}, info) => {
  test.setTimeout(80000);
  await signUp(page);
  await navigate(page, "Exam Hub");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const destination = page.getByRole("combobox", { name: "Country or territory", exact: true });
  await button("International").click();
  if (process.env.CAPTURE_EXAMS)
    await page.screenshot({
      animations: "disabled",
      path: process.env.CAPTURE_EXAMS + "/world-" + info.project.name + ".png",
    });
  await button("Plan Gaokao").click();
  await expect(page.getByText(/3\+1\+2 model/)).toBeVisible();
  await button("✓ Provincial electives").click();
  await expect(page.getByLabel("Topics in priority order")).not.toHaveValue(/Provincial electives/);
  await fits(page);
  await button("All exams").click();
  await button("Europe").click();
  await page.getByLabel("Institution or exam body").selectOption("UCAT Consortium");
  await button("Plan UCAT").click();
  await expect(page.getByText(/professional responses/)).toBeVisible();
  await button("All exams").click();
  await destination.selectOption("US");
  await button("Remember country").click();
  await expect(button("Remember country")).toHaveCount(0);
  await page.reload();
  await expect(destination).toHaveValue("US");
  await page.getByLabel("Search exams").fill("SAT");
  await button("Plan SAT").click();
  await expect(page.getByText(/Linear models/)).toBeVisible();
  await fits(page);
  if (process.env.CAPTURE_EXAMS)
    await page.screenshot({ path: process.env.CAPTURE_EXAMS + "/syllabus-" + info.project.name + ".png" });
  await button("All exams").click();
  await destination.selectOption("BT");
  await expect(page.getByText(/No named local track/)).toBeVisible();
  await button("Add institution exam").click();
  await page.getByLabel("Exam name").fill("Entrance assessment");
  await page.getByLabel("Topics in priority order").fill("Algebra, Reading");
  await page.getByLabel("School, academy, university or authority").fill("Example Academy");
  await button("Save syllabus").click();
  await expect(button("Saved in My syllabi")).toBeVisible();
  await page.reload();
  await button("My syllabi").click();
  await expect(page.getByText("Bhutan · Example Academy")).toBeVisible();
  await button("View syllabus").click();
  await expect(page.getByLabel("Topics in priority order")).toHaveValue("Algebra, Reading");
  await button("Save to study calendar").click();
  await expect(page.getByText(/Entrance assessment saved/)).toBeVisible();
  await fits(page);
});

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
  await expect(page.getByRole("link", { name: "NEET UG", exact: true })).toHaveAttribute(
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

test("revise a curriculum, change courses and review private learning activity", async ({ page }) => {
  test.setTimeout(90000);
  const { email } = await signUp(page);
  await navigate(page, "Exam Hub");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const open = async (name: string) => {
    await page.getByLabel("Search exams", { exact: true }).fill(name);
    await button("Plan " + name).click();
  };
  const topics = page.getByLabel("Topics in priority order");
  await open("CGPSC State Service");
  await topics.fill("Chhattisgarh geography, Indian polity");
  await page.getByLabel("Duration").selectOption("7");
  await button("Save to study calendar").click();
  await button("Edit curriculum").click();
  await expect(topics).toHaveValue(/Chhattisgarh geography/);
  await topics.fill("Raipur history, Rivers");
  await button("Replace study sessions").click();
  await expect(topics).toBeVisible();
  await page.getByLabel(/Confirm replacement/).check();
  await button("Replace study sessions").click();
  await page
    .getByRole("button", { name: /Raipur history/ })
    .first()
    .click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Questions attempted").fill("10");
  await form.getByLabel("Correct answers").fill("8");
  await form.getByLabel("Completed").check();
  await button("Save study entry").click();
  await expect(page.getByText("80%", { exact: true })).toBeVisible();
  await button("Change course").click();
  await open("UPSC Civil Services");
  await button("Cancel changes").click();
  await expect(page.getByLabel("My exam")).toHaveValue("Exam · CGPSC State Service");
  await button("Change course").click();
  await open("UPSC Civil Services");
  await topics.fill("Constitution, Ethics");
  await page.getByLabel("Duration").selectOption("4");
  await page.getByLabel(/Confirm replacement/).check();
  await button("Replace study sessions").click();
  await expect(page.getByLabel("My exam")).toHaveValue("Exam · UPSC Civil Services");
  await expect(page.getByLabel("My exam").locator("option")).toHaveCount(2);
  await page.reload();
  await expect(page.getByLabel("My exam")).toHaveValue("Exam · UPSC Civil Services");
  await button("Profile menu").click();
  await button("My learning profile").click();
  const profile = page.getByRole("region", { name: "Learning profile" });
  await expect(profile).toContainText(email);
  await expect(profile).toContainText("Free account");
  await expect(profile).toContainText("1 / 1 sessions");
  await expect(profile).toContainText("80%");
  await button("Previous week").click();
  await expect(profile).toContainText("No completed sessions");
  await button("Next week").click();
  await page.getByLabel("Contact number").fill("+12025550135");
  await button("Save contact").click();
  await expect(profile).toContainText("Contact saved.");
  await page.reload();
  await expect(page.getByLabel("Contact number")).toHaveValue("+12025550135");
  await fits(page);
});
