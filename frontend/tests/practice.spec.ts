import { test, expect } from "@playwright/test";
import { navigate, signUp } from "./account";
import { catalogue, findExams } from "../app/center/exams/catalog";
import { countries } from "../app/center/exams/countries";
import { localTemplates } from "../app/center/exams/world";
import { sample } from "../app/center/exams/papers";
import { fromNotes, modes } from "../app/center/exams/materials";

const notes =
  "Chlorophyll captures light energy during photosynthesis. Stomata regulate gas exchange across the leaf surface. Roots absorb mineral nutrients from moist soil. Xylem transports water from roots to leaves. Phloem distributes dissolved sugars to growing cells. Guard cells control the opening of each pore.";
test("catalogue papers and note extraction", () => {
  const signatures = new Map<string, string>();
  for (const e of [...catalogue, ...countries.flatMap(localTemplates)]) {
    const qs = sample(e).questions;
    const signature = JSON.stringify(qs.map((q) => q.prompt).sort());
    if (signatures.has(signature))
      throw Error("Duplicate paper " + e.name + " and " + signatures.get(signature));
    signatures.set(signature, e.name);
    if (JSON.stringify(sample(e).questions) !== JSON.stringify(qs)) throw Error("Unstable paper " + e.name);
    if (
      qs.length !== 6 ||
      new Set(qs.map((q) => q.prompt)).size !== 6 ||
      qs.some(
        (q) =>
          !q.key ||
          q.why.length < 70 ||
          q.why.length > 650 ||
          q.key.length > 700 ||
          q.options.some((option) => !option || option.length > 220) ||
          (q.kind === "MCQ" && !/^[A-D]$/.test(q.key)) ||
          !q.prompt ||
          q.prompt.length > 650 ||
          q.topic.length > 130 ||
          (q.options.length && new Set(q.options).size !== 4),
      )
    )
      throw Error(e.name);
  }
  const paper = (name: string) => sample(findExams(name, "", "", "").find((x) => x.name === name)!);
  expect(paper("GATE RA").questions.map((q) => q.topic)).toContain("Calibration");
  expect(paper("CA Final").questions.map((q) => q.topic)).toContain("Audit evidence");
  expect(paper("Class 6 school exams").questions.map((q) => q.topic)).toContain("Fractions");
  expect(paper("JEE Main").questions.filter((q) => q.kind === "Numerical")).toHaveLength(2);
  expect(paper("JEE Advanced").questions.some((q) => q.kind === "Multiple")).toBe(true);
  expect(paper("NEET UG").questions.every((q) => q.kind === "MCQ")).toBe(true);
  expect(paper("IBPS PO").questions.map((q) => q.kind)).toContain("Descriptive");
  expect(paper("Delhi Judicial Service").questions.some((q) => q.topic === "Judgment writing")).toBe(true);
  const personal = { ...catalogue[0], personal: true, name: "JEE Main", topics: ["Personal topic"] };
  expect(sample(personal).questions.every((q) => q.topic === "Personal topic")).toBe(true);
  for (const mode of modes) {
    const q = fromNotes(notes, mode).questions;
    expect(q).toHaveLength(6);
    if (mode !== "Mixed") expect(q.every((x) => x.kind === mode)).toBe(true);
    expect(
      q.every((x) =>
        x.kind === "MCQ"
          ? notes.toLowerCase().includes(x.options["ABCD".indexOf(x.key)])
          : notes.includes(x.key),
      ),
    ).toBe(true);
  }
  expect(() => fromNotes("", "Short")).toThrow();
});

test("download paper, generate from material and reopen a scheduled attempt", async ({ page }, info) => {
  test.setTimeout(115000);
  await signUp(page);
  await navigate(page, "Exam Hub");
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  async function capture(name: string) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
    if (process.env.CAPTURE_STUDIO)
      await page.screenshot({
        path: process.env.CAPTURE_STUDIO + "/" + name + "-" + info.project.name + ".png",
        animations: "disabled",
      });
  }
  await page.getByRole("button", { name: "JEE Advanced", exact: true }).waitFor();
  await capture("hub");
  await click("JEE Advanced");
  await expect(page.getByRole("link", { name: /JEE Advanced 2027 syllabus/ })).toHaveAttribute(
    "href",
    "https://jeeadv.ac.in/syllabus.html",
  );
  await click("Roadmap");
  await expect(page.getByText(/Choose a baseline/)).toBeVisible();
  await capture("map");
  const [file] = await Promise.all([page.waitForEvent("download"), click("Sample paper PDF")]);
  expect(await file.failure()).toBeNull();
  expect(file.suggestedFilename()).toMatch(/JEE Advanced.*\.pdf/);
  await click("Practice");
  const preview = page.getByText("Preview questions", { exact: true });
  await preview.click();
  await page.getByText("Show solution 2", { exact: true }).click();
  await expect(page.getByText(/Symmetry gives/)).toBeVisible();
  await capture("worked");
  await preview.click();
  await click("Start practice");
  await page.getByRole("checkbox").first().check();
  await page.getByLabel("Numerical answer 2").fill("5");
  await click("Submit for review");
  await expect(page.getByText(/1 \/ 6 objective/)).toBeVisible();
  await click("Close review");
  await click("All exams");
  await click("IBPS PO");
  await click("Practice");
  await capture("practice");
  await page.getByLabel("Study material").setInputFiles({
    name: "paper.pdf",
    mimeType: "application/pdf",
    buffer: await (await import("node:fs/promises")).readFile(await file.path()),
  });
  await expect(page.getByLabel("Study notes")).toHaveValue(/Practice|NEXUS/);
  await page
    .getByLabel("Study material")
    .setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from(notes) });
  await expect(page.getByLabel("Study notes")).toHaveValue(notes);
  await click("Generate questions");
  await expect(page.getByText("Private notes · Mixed practice")).toBeVisible();
  await click("Schedule test");
  await expect(page.getByText("Practice calendar")).toBeVisible();
  await page.reload();
  await click("Practice tests");
  await page.getByRole("button", { name: /IBPS PO practice/ }).click();
  await click("Begin test");
  await page.getByRole("radio").first().check();
  await page.getByLabel("Written answer 2").fill("Gas exchange");
  await capture("attempt");
  await click("Submit for review");
  await expect(page.getByText(/4 written responses/)).toBeVisible();
  await click("Done reviewing");
  await navigate(page, "Calendar");
  await page
    .getByRole("button", { name: /IBPS PO practice/ })
    .first()
    .click();
  await expect(page.getByText(/Your answer · Gas exchange/)).toBeVisible();
});
