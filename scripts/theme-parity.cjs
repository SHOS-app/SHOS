// theme-parity.cjs — 28 Dec 2026 (batch 3: dark + colour-blind live parity).
// Runs axe-core and header-icon geometry on a production preview build with
// Dark mode and the CVD-safe palette enabled through the real Settings UI.
// Demo data only; private report in SHOS-artifacts/beta-sim/.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const APP_URL = process.env.SMOKE_TEST_URL || "http://localhost:5183";
const PLAYWRIGHT_EXECUTABLE = process.env.PLAYWRIGHT_EXECUTABLE || undefined;
const OUT_DIR = path.resolve(__dirname, "..", "..", "SHOS-artifacts", "beta-sim");
const AXE_SOURCE = fs.readFileSync(require.resolve("axe-core"), "utf8");

const results = { checks: [], works: [], polish: [], edgeCases: [] };
const record = (bucket, text) => results[bucket].push(text);
const check = (cond, label, detail = "") => {
  results.checks.push({ label, pass: !!cond, detail });
  record(cond ? "works" : "edgeCases", cond ? label : `FAILED: ${label}${detail ? " — " + detail : ""}`);
};

async function clearPrompts(page) {
  for (const label of ["Skip", "Not now", "Get started"]) {
    const b = page.getByRole("button", { name: label, exact: true });
    if (await b.count()) await b.first().click({ timeout: 2500 }).catch(() => {});
  }
  for (let i = 0; i < 8; i++) {
    const dialogs = page.locator('[role="dialog"]');
    if (!(await dialogs.count())) break;
    const top = dialogs.last();
    const d = top.getByRole("button", { name: /^(Not now|Keep it for now|Close|Cancel|Skip|Back)$/i }).first();
    if (await d.count()) await d.click({ timeout: 2500 }).catch(() => {});
    else await page.keyboard.press("Escape").catch(() => {});
    await page.waitForTimeout(100);
  }
}
async function nav(page, label) {
  await clearPrompts(page);
  const tab = page.getByRole("navigation", { name: "Main navigation" }).getByRole("button", { name: label, exact: true }).first();
  if (!(await tab.count())) throw new Error(`nav("${label}") missing`);
  await tab.click({ timeout: 8000 });
}
async function axeRun(page) {
  await page.evaluate(AXE_SOURCE);
  await page.waitForFunction(() => typeof window.axe?.run === "function", undefined, { timeout: 8000 });
  const r = await page.evaluate(async () => window.axe.run(document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
  }));
  return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length,
    targets: v.nodes.slice(0, 3).map((n) => `${n.target.join(" ")} | ${(n.failureSummary || "").replace(/\s+/g, " ")}`) }));
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ executablePath: PLAYWRIGHT_EXECUTABLE });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "Europe/London" });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  try {
    await page.goto(APP_URL, { waitUntil: "networkidle" });
    for (const label of ["Skip", "Not now", "Get started"]) {
      const b = page.getByRole("button", { name: label, exact: true });
      if (await b.count()) await b.first().click({ timeout: 2500 }).catch(() => {});
    }
    await page.waitForFunction(() => !!document.querySelector('[role="navigation"][aria-label="Main navigation"]'), undefined, { timeout: 20000 });
    await clearPrompts(page);

    // Open Settings → Colour scheme (DesignScreen) and turn on both switches.
    await nav(page, "Home");
    await page.locator('[data-tour="settings-icon"]').first().click({ timeout: 8000 });
    const settings = page.getByRole("dialog", { name: "Settings" });
    await settings.waitFor({ state: "visible", timeout: 8000 });
    await settings.getByRole("button", { name: "Colour scheme", exact: true }).first().click({ timeout: 8000 });
    await page.getByRole("dialog", { name: /Colour scheme|Design/i }).first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
    const toggles = ["Dark mode", "Colour-blind friendly palette"];
    for (const name of toggles) {
      const sw = page.getByRole("switch", { name, exact: true }).first();
      if (!(await sw.count())) { check(false, `${name} switch present in Design screen`); continue; }
      const before = await sw.getAttribute("aria-checked");
      if (before !== "true") await sw.click({ timeout: 5000 });
      check((await sw.getAttribute("aria-checked")) === "true", `${name} enabled`);
    }
    await clearPrompts(page);

    // Sweep every top-level module plus key settings sub-screens.
    const screens = ["Home", "Contacts", "Encounter", "Medication", "Healthcare"];
    for (const screen of screens) {
      await nav(page, screen);
      await page.waitForTimeout(250);
      const violations = await axeRun(page);
      const vText = violations.map((v) => `${v.id}(${v.nodes})`).join(", ");
      check(!violations.length, `${screen} dark+CVD axe clean`, vText + JSON.stringify(violations.map((v) => v.targets)));
      const headerHeights = await page.evaluate(() => {
        const header = document.querySelector('[data-module-banner="1"]') || document.querySelector('[role="banner"]') || document.querySelector('main > div:first-child');
        return [...(header?.querySelectorAll('[role="button"]') || [])]
          .filter((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom < 220 && r.width > 0; })
          .map((el) => Math.round(el.getBoundingClientRect().height));
      });
      if (headerHeights.length) record("works", `${screen} header target heights: ${JSON.stringify([...new Set(headerHeights)])}`);
    }
    check(pageErrors.length === 0, "no uncaught page errors in dark+CVD sweep", pageErrors.join(" | "));
  } finally {
    await browser.close();
  }

  const failed = results.checks.filter((c) => !c.pass);
  const summary = { generatedAt: new Date().toISOString(), url: APP_URL, theme: "dark + CVD-safe palette",
    checks: results.checks.length, failed, results, pageErrors };
  fs.writeFileSync(path.join(OUT_DIR, "theme-parity-report.json"), JSON.stringify(summary, null, 2));
  const md = [
    "# Dark + CVD live parity report (demo data only)", "",
    `Generated ${summary.generatedAt} against ${APP_URL} · ${summary.checks} checks · ${failed.length} failed`, "",
    "**Works**", ...results.works.map((x) => `- ${x}`), "",
    "**Polish**", ...(results.polish.length ? results.polish.map((x) => `- ${x}`) : ["- None noted"]), "",
    "**Edge cases**", ...(results.edgeCases.length ? results.edgeCases.map((x) => `- ${x}`) : ["- None noted"]),
  ];
  fs.writeFileSync(path.join(OUT_DIR, "theme-parity-report.md"), md.join("\n"));
  console.log(`THEME PARITY: ${summary.checks} checks, ${failed.length} failed, ${pageErrors.length} page errors`);
  for (const f of failed) console.log("  - " + f.label + (f.detail ? " — " + f.detail : ""));
  console.log(`Report: ${path.join(OUT_DIR, "theme-parity-report.md")}`);
  if (failed.length || pageErrors.length) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
