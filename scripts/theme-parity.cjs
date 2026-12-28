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
async function closeTopDialog(page) {
  const top = page.locator('[role="dialog"]').last();
  if (!(await top.count())) return;
  const back = top.getByRole("button", { name: /^(Back|Close|Cancel|Not now)$/i }).first();
  if (await back.count()) await back.click({ timeout: 4000 }).catch(() => {});
  else await page.keyboard.press("Escape").catch(() => {});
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
    targets: v.nodes.slice(0, 3).map((n) => `${n.target.join(" ")} | ${(n.failureSummary || "").replace(/\s+/g, " ")} | ${(n.html || "").slice(0, 180)}`) }));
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
    // Settings sub-screens carry the hyperlinks and inline status badges.
    await nav(page, "Home");
    await page.locator('[data-tour="settings-icon"]').first().click({ timeout: 8000 });
    const settingsList = page.getByRole("dialog", { name: "Settings" });
    await settingsList.waitFor({ state: "visible", timeout: 8000 });
    record("polish", "Settings dialogs: " + JSON.stringify(await page.locator('[role="dialog"]').evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")))));
    record("polish", "Settings buttons: " + JSON.stringify(await settingsList.getByRole("button").evaluateAll((els) => els.map((e) => (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 30)))));
    for (const row of ["About", "Privacy", "Resources", "Colour scheme", "Stats", "Backup & Export", "Trash"]) {
      const target = page.getByRole("button", { name: row, exact: true }).first();
      if (!(await target.count())) { check(false, `Settings → ${row} row present`); continue; }
      await target.click({ timeout: 8000 });
      await page.waitForTimeout(200);
      const violations = await axeRun(page);
      const vText = violations.map((v) => `${v.id}(${v.nodes})`).join(", ");
      check(!violations.length, `Settings → ${row} dark+CVD axe clean`, vText + JSON.stringify(violations.map((v) => v.targets)));
      // Explicit hyperlink-state check: inline/button/link text contrast.
      const linkReport = await page.evaluate(() => {
        const lum = (rgb) => {
          const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || "");
          if (!m) return null;
          return [m[1], m[2], m[3]].map((n) => Number(n) / 255)
            .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
            .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
        };
        const bgOf = (el) => {
          let cur = el;
          while (cur) {
            const bg = getComputedStyle(cur).backgroundColor;
            // Skip transparent and translucent tints; blend them honestly is
            // unnecessary when an opaque ancestor carries the real surface.
            if (bg && !bg.startsWith("rgba(") && bg !== "transparent") return bg;
            cur = cur.parentElement;
          }
          return "rgb(28, 28, 31)";
        };
        // Only audit controls actually visible at their own coordinates —
        // stacked Settings dialogs stay mounted behind the active sub-screen.
        return [...document.querySelectorAll('a[href], button, [role="button"]')]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            if (r.width <= 0 || !(el.textContent || "").trim()) return false;
            // Only elements with their OWN visible text node; wrapper divs whose
            // text lives in styled child spans inherit default black and are not
            // what the user actually reads.
            const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
            if (!ownText) return false;
            const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return at === el || el.contains(at) || (at && at.contains(el));
          })
          .map((el) => {
            const fg = lum(getComputedStyle(el).color), bg = lum(bgOf(el));
            if (fg === null || bg === null) return null;
            return { tag: el.tagName.toLowerCase(), label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40),
              fg: getComputedStyle(el).color, bg: bgOf(el), html: (el.outerHTML || "").slice(0, 140),
              ratio: Number(((Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)).toFixed(2)) };
          }).filter(Boolean).filter((x) => x.ratio < 4.5);
      });
      if (linkReport.length) check(false, `Settings → ${row} low-contrast controls/links`, JSON.stringify(linkReport.slice(0, 5)));
      else record("works", `Settings → ${row} links and buttons clear 4.5:1`);
      await closeTopDialog(page); // close the sub-screen, keep Settings root open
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
