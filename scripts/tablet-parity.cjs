// tablet-parity.cjs — 29 Dec 2026 "contained wide-screen polish".
// Owner chose to reuse the existing desktop-width grid branches on tablets
// without inventing a two-pane redesign. This harness audits the two real
// tablet shapes (820x1180 portrait and 1024x768 landscape) across the five
// main screens for overflow, clipped controls, axe violations and target
// sizes, and writes private demo-only screenshots to SHOS-artifacts/play-prep/.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const APP_URL = process.env.SMOKE_TEST_URL || "http://localhost:5183";
const PLAYWRIGHT_EXECUTABLE = process.env.PLAYWRIGHT_EXECUTABLE || undefined;
const AXE_SOURCE = fs.readFileSync(require.resolve("axe-core"), "utf8");
const OUT_DIR = path.resolve(__dirname, "..", "..", "SHOS-artifacts", "play-prep", "tablet-screenshots");
fs.mkdirSync(OUT_DIR, { recursive: true });

const VIEWPORTS = [
  { name: "820x1180", width: 820, height: 1180 },
  { name: "1024x768", width: 1024, height: 768 },
];
const SCREENS = ["Home", "Contacts", "Encounter", "Medication", "Healthcare"];
// Same WCAG 2.5.8 inline-text-link exemption as visual-parity.cjs: these are
// inline prose links, not standalone icon/tap targets.
const INLINE_LINK_EXEMPT = [
  "Correct last dose", "Get the app", "GitHub", "Open",
  "View clinical evidence and sources", "SHOS-app.github.io/SHOS/",
];

async function boot(page) {
  await page.goto(APP_URL, { waitUntil: "networkidle" });
  for (const label of ["Skip", "Not now", "Get started"]) {
    const b = page.getByRole("button", { name: label, exact: true });
    if (await b.count()) await b.first().click({ timeout: 2500 }).catch(() => {});
  }
  await page.waitForFunction(
    () => !!document.querySelector('[role="navigation"][aria-label="Main navigation"]'),
    undefined, { timeout: 20000 }
  );
  for (let i = 0; i < 8; i++) {
    const dialogs = page.locator('[role="dialog"]');
    if (!(await dialogs.count())) break;
    const top = dialogs.last();
    const dismiss = top.getByRole("button", { name: /^(Not now|Keep it for now|Close|Cancel|Skip|Back)$/i }).first();
    if (await dismiss.count()) await dismiss.click({ timeout: 2500 }).catch(() => {});
    else await page.keyboard.press("Escape").catch(() => {});
    await page.waitForTimeout(100);
  }
  for (let i = 0; i < 6; i++) {
    const btn = page.locator('[aria-label*="Dismiss"], [aria-label*="dismiss"]').first();
    if (!(await btn.count())) break;
    await btn.click({ timeout: 2500 }).catch(() => {});
  }
}

async function nav(page, label) {
  const tab = page.getByRole("navigation", { name: "Main navigation" })
    .getByRole("button", { name: label, exact: true }).first();
  if (await tab.count()) await tab.click({ timeout: 10000 });
  await page.waitForTimeout(350);
}

async function measure(page, vpName, screen) {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    document.querySelectorAll("*").forEach((el) => { if (el.scrollTop) el.scrollTop = 0; });
  });
  if (!(await page.evaluate(() => typeof window.axe !== "undefined"))) {
    await page.evaluate(AXE_SOURCE);
  }
  const info = await page.evaluate(async () => {
    const w = window.innerWidth;
    const interactive = [...document.querySelectorAll("button, [role=button], input, select, a[href]")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
    const outside = interactive.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.right > w + 1 || r.left < -1;
    }).map((el) => (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30));
    const small = interactive.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.height < 24 || r.width < 24;
    }).map((el) => ({ label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30), w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) }));
    const axeResult = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } });
    return {
      docOverflow: document.documentElement.scrollWidth > w + 1,
      outsideControls: outside,
      smallTargets: small,
      axe: axeResult.violations.map((v) => `${v.id}(${v.nodes.length})`),
      h1: !!(document.querySelector("h1") && document.querySelector("h1").innerText.trim()),
    };
  });
  await page.screenshot({ path: path.join(OUT_DIR, `${vpName}-${screen}.png`) });
  return info;
}

(async () => {
  const browser = await chromium.launch({ executablePath: PLAYWRIGHT_EXECUTABLE });
  const results = [];
  const pageErrors = [];
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on("pageerror", (e) => pageErrors.push(`${vp.name}: ${e.message}`));
    await boot(page);
    for (const screen of SCREENS) {
      await nav(page, screen);
      const info = await measure(page, vp.name, screen);
      const bad = info.docOverflow || info.outsideControls.length > 0 || info.axe.length > 0 || !info.h1
        || info.smallTargets.some((t) => !/^https?:/.test(t.label) && !INLINE_LINK_EXEMPT.includes(t.label));
      results.push({ viewport: vp.name, screen, ...info, bad });
      console.log(`${vp.name} ${screen.padEnd(12)} ${bad ? "FAIL" : "PASS"} axe=${info.axe.length} outside=${info.outsideControls.length} small=${info.smallTargets.length} overflow=${info.docOverflow}`);
    }
    await context.close();
  }
  const failed = results.filter((r) => r.bad);
  const report = { generatedAt: new Date().toISOString(), viewports: VIEWPORTS, results, pageErrors };
  fs.writeFileSync(path.join(OUT_DIR, "tablet-parity-report.json"), JSON.stringify(report, null, 2));
  console.log(`TABLET PARITY: ${results.length} checks, ${failed.length} failed, ${pageErrors.length} page errors`);
  for (const f of failed) console.log("  -", f.viewport, f.screen, JSON.stringify({ axe: f.axe, outside: f.outsideControls, small: f.smallTargets, overflow: f.docOverflow }));
  await browser.close();
  if (failed.length || pageErrors.length) process.exitCode = 1;
})().catch((e) => { console.log("TABLET PARITY FAILED", e.message.slice(0, 500)); process.exit(1); });
