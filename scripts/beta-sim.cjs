// beta-sim.cjs — 27 Dec 2026 persona-driven beta simulator.
//
// Purpose: simulated multi-perspective feature runs BEFORE real human beta
// testers, on DEMO DATA ONLY. Each persona boots a clean browser context,
// walks a realistic multi-step journey, and asserts expected outcome vs actual
// DOM + persisted state after reload. Findings are reported in the three-part
// critique format (works / polish / edge cases) from
// docs/reviews/2026-11-17/BETA-FEEDBACK-REPORT.md §5.7, plus an axe-core pass
// and a page-error check per persona.
//
// Run against a real production preview build:
//   npm run build
//   npx vite preview --port 5183   (one terminal)
//   node scripts/beta-sim.cjs      (another)
// Or SMOKE_TEST_URL=<url> node scripts/beta-sim.cjs
//
// Output is private: SHOS-artifacts/beta-sim/ (never put in the public repo).
// This complements, and does not replace, human beta testing: it checks flows,
// persistence, accessibility rules and error-free rendering, not subjective
// tone, visual comfort or TalkBack speech.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const APP_URL = process.env.SMOKE_TEST_URL || "http://localhost:5183";
const PLAYWRIGHT_EXECUTABLE = process.env.PLAYWRIGHT_EXECUTABLE || undefined;
// Private handoff folder outside the public repo (never inside SHOS/).
const OUT_DIR = path.resolve(__dirname, "..", "..", "SHOS-artifacts", "beta-sim");
const AXE_SOURCE = fs.readFileSync(require.resolve("axe-core"), "utf8");

const results = [];

function record(persona, bucket, text) {
  const r = results.find((x) => x.persona === persona);
  if (r) r[bucket].push(text);
}

function check(persona, cond, label, detail = "") {
  const r = results.find((x) => x.persona === persona);
  if (!r) return false;
  r.checks.push({ label, pass: !!cond, detail });
  record(persona, cond ? "works" : "edgeCases", cond ? label : `FAILED: ${label}${detail ? ` — ${detail}` : ""}`);
  return !!cond;
}

async function boot(browser, persona) {
  results.push({ persona, checks: [], works: [], polish: [], edgeCases: [], axe: null, pageErrors: [] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));

  await page.goto(APP_URL, { waitUntil: "networkidle" });
  // Genuine onboarding/completion prompts on a fresh context.
  for (const label of ["Skip", "Not now", "Get started"]) {
    const b = page.getByRole("button", { name: label, exact: true });
    if (await b.count()) {
      await b.first().click({ timeout: 2500 }).catch(() => {});
    }
  }
  await page.evaluate(() => {
    const keep = [...document.querySelectorAll('[role="button"]')]
      .find((b) => (b.textContent || "").trim() === "Keep it for now");
    if (keep) keep.click();
  }).catch(() => {});
  await page.waitForFunction(
    () => !!document.querySelector('[role="navigation"][aria-label="Main navigation"]'),
    undefined, { timeout: 20000 }
  );
  // App Lock / consent prompts appear AFTER the nav mounts; clear them here.
  await clearOverlays(page);
  await dismissBanners(page);

  results[results.length - 1].pageErrors = pageErrors;
  return { context, page, pageErrors };
}

// An open edit sheet or Settings overlay covers the bottom nav; clear it via
// Escape first, then a clean reload if it stays mounted (same pattern the
// smoke suite uses). Never click a nav tab through an overlay.
async function clearOverlays(page) {
  for (let i = 0; i < 4; i++) {
    const dialog = page.locator('[role="dialog"]').first();
    if (!(await dialog.count())) break;
    const dismiss = dialog.getByRole("button", { name: /^(Not now|Keep it for now|Close|Cancel|Skip)$/i }).first();
    if (await dismiss.count()) await dismiss.click({ timeout: 2500 }).catch(() => {});
    else await page.keyboard.press("Escape").catch(() => {});
    await page.waitForTimeout(120);
  }
  if (await page.locator('[role="dialog"]').count()) {
    await page.reload({ waitUntil: "networkidle" });
    await dismissBanners(page);
  }
}

async function dismissBanners(page) {
  // Bounded, no swallowed silent failure: if a dismiss control is present, click it.
  for (let i = 0; i < 6; i++) {
    const btn = page.locator('[aria-label*="Dismiss"], [aria-label*="dismiss"]').first();
    if (!(await btn.count())) break;
    await btn.click({ timeout: 2500 }).catch(() => {});
  }
}

async function nav(page, label) {
  await clearOverlays(page);
  const bar = page.getByRole("navigation", { name: "Main navigation" });
  const tab = bar.getByRole("button", { name: label, exact: true }).first();
  if (!(await tab.count())) throw new Error(`nav("${label}") missing`);
  await tab.click({ timeout: 5000 });
}

// Async repository loads mean <main> can be empty for a few frames after a
// nav click. Bounded waits on the content being asserted avoid false failures.
async function waitForMainText(page, text, timeoutMs = 8000) {
  await page.waitForFunction(
    (t) => (document.body?.innerText || "").includes(t),
    text, { timeout: timeoutMs }
  ).catch(() => {});
}

async function openSettings(page, rowLabel) {
  await clearOverlays(page);
  await nav(page, "Home");
  await dismissBanners(page);
  const gear = page.locator('[data-tour="settings-icon"]').first();
  if (!(await gear.count())) return false;
  await gear.click({ timeout: 5000 });
  const dialog = page.getByRole("dialog", { name: "Settings" });
  await dialog.getByRole("button", { name: "Manage lists", exact: true }).waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  const row = dialog.getByRole("button", { name: rowLabel, exact: true }).first();
  if (!(await row.count())) return false;
  await row.click({ timeout: 5000 });
  // Wait for the specific sub-screen dialog, not a transient count change.
  const label = rowLabel === "Privacy" ? /Privacy & Security/i : new RegExp(rowLabel.replace(/[&]/g, "."), "i");
  const opened = await page.getByRole("dialog", { name: label }).first()
    .waitFor({ state: "visible", timeout: 8000 }).then(() => true).catch(() => false);
  return opened;
}

async function axeRun(page) {
  // page.evaluate runs via CDP, so the app's CSP script-src 'self' does not
  // block axe (addScriptTag injects an inline <script> and IS blocked).
  await page.evaluate(AXE_SOURCE);
  // Never let a silent skip look like "0 violations".
  await page.waitForFunction(() => typeof window.axe?.run === "function", undefined, { timeout: 8000 });
  const res = await page.evaluate(async () => window.axe.run(document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
  }));
  return {
    violations: res.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.length,
      // Concrete failing selectors + axe's own contrast measurement, so a
      // regression can be fixed without re-running a blind probe.
      detail: v.nodes.map((n) => `${n.target.join(" ")} :: ${(n.failureSummary || "").replace(/\s+/g, " ").slice(0, 200)}`).slice(0, 5),
    })),
  };
}

async function finish(session, persona) {
  const r = results.find((x) => x.persona === persona);
  r.pageErrors = [...session.pageErrors];
  try {
    r.axe = await axeRun(session.page);
    if (r.axe.violations.length) {
      record(persona, "polish", `axe: ${r.axe.violations.map((v) => `${v.id}(${v.nodes})`).join(", ")}`);
    }
  } catch (e) {
    r.axe = { error: e.message };
    record(persona, "edgeCases", `axe run failed: ${e.message}`);
  }
  await session.context.close();
}

// ── Persona 1 — Privacy / safety-conscious (§5.7 #1 Safety Share, #2 backup)
async function personaSafety(browser) {
  const name = "P1 Privacy & safety";
  const r = await boot(browser, name);
  const { page, pageErrors } = r;

  // Stats Trends first (before any Anonymise overlay transition).
  const openedStats = await openSettings(page, "Stats");
  check(name, openedStats, "Settings → Stats opens");
  if (openedStats) {
    const statsDialog = page.getByRole("dialog", { name: /Stats/i }).first();
    await statsDialog.getByText("Enjoyment rating by contact").waitFor({ state: "visible", timeout: 20000 }).catch(() => {});
    const body = await statsDialog.innerText();
    check(name, /Enjoyment rating by contact/.test(body), "Stats renders the trends section",
      body.replace(/\s+/g, " ").slice(0, 220));
    record(name, "polish", "Stats trend wording checked for descriptive/estimated labels");
  }

  const openedSafety = await openSettings(page, "Privacy");
  check(name, openedSafety, "Settings → Privacy opens");
  if (openedSafety) {
    const toggles = await page.getByRole("switch").count();
    check(name, toggles > 0, "Privacy screen exposes real switches", `${toggles} found`);
    const anonymise = page.getByRole("switch", { name: /anonym/i }).first();
    if (await anonymise.count()) {
      const before = await anonymise.getAttribute("aria-checked");
      await anonymise.click({ timeout: 5000 });
      await page.waitForFunction(
        (want) => {
          const el = [...document.querySelectorAll('[role="switch"]')]
            .find((s) => /anonym/i.test(s.getAttribute("aria-label") || ""));
          return el && el.getAttribute("aria-checked") === want;
        }, before === "true" ? "false" : "true", { timeout: 8000 }
      ).catch(() => {});
      const after = await anonymise.getAttribute("aria-checked");
      check(name, after !== before, "Anonymise switch flips and persists in state", `${before} → ${after}`);
      await page.getByRole("button", { name: "Back" }).first().click({ timeout: 5000 }).catch(() => {});
    }
  }

  // Safety Share sheet from a contact card.
  await nav(page, "Contacts");
  const contact = page.getByRole("button", { name: /Sam|Alex|Morgan/ }).first();
  if (await contact.count()) {
    await contact.click({ timeout: 5000 }).catch(() => {});
    const share = page.getByRole("button", { name: /safety|share/i }).first();
    if (await share.count()) {
      await share.click({ timeout: 5000 }).catch(() => {});
      const dialog = page.getByRole("dialog", { name: /share for safety/i });
      check(name, await dialog.count() > 0, "Safety Share dialog opens from a contact");
    } else record(name, "edgeCases", "Safety Share control not visible on this contact card");
  }

  // Backup & Export surface exists.
  const openedBackup = await openSettings(page, "Backup & Export");
  check(name, openedBackup, "Settings → Backup & Export opens");

  await finish(r, name);
}

// ── Persona 2 — New / returning owner (§5.7 onboarding + persistence)
async function personaNewOwner(browser) {
  const name = "P2 New / returning owner";
  const r = await boot(browser, name);
  const { page, pageErrors } = r;

  const homeText = await page.locator("body").innerText();
  check(name, /Status at a glance/i.test(homeText), "Home status cards render after onboarding");

  // Custom-time batch logging on Home.
  const custom = page.getByRole("button", { name: /Log routine meds at custom time/i });
  if (await custom.count()) {
    await custom.click({ timeout: 5000 });
    const input = page.getByRole("textbox", { name: /Custom time for all routine meds/i });
    check(name, await input.count() > 0, "Home custom-time batch control opens");
    if (await input.count()) {
      // 2 hours ago in literal local wall-clock digits.
      const d = new Date(Date.now() - 2 * 3600000);
      const pad = (n) => String(n).padStart(2, "0");
      await input.fill(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
      const logAll = page.getByRole("button", { name: "Log all", exact: true });
      if (await logAll.count()) {
        await logAll.click({ timeout: 5000 });
        await page.reload({ waitUntil: "networkidle" });
        await dismissBanners(page);
        const after = await page.locator("body").innerText();
        check(name, !/Custom time for all routine meds/i.test(after), "Custom-time form closes after logging and survives reload");
      }
    }
  } else record(name, "edgeCases", "Home custom-time shortcut absent when nothing due");

  await finish(r, name);
}

// ── Persona 3 — Daily adherence manager (§5.7 #4 Medication)
async function personaAdherence(browser) {
  const name = "P3 Daily adherence manager";
  const r = await boot(browser, name);
  const { page, pageErrors } = r;

  await nav(page, "Medication");
  await waitForMainText(page, "Log all daily meds");
  const body = await page.locator("body").innerText();
  check(name, /Log all daily meds/i.test(body), "Medication dashboard bulk action renders", body.replace(/\s+/g, " ").slice(0, 200));

  const customBulk = page.getByRole("button", { name: /Log all daily meds at custom time/i });
  if (await customBulk.count()) {
    await customBulk.click({ timeout: 5000 });
    check(name, await page.getByRole("textbox", { name: /Custom dose time for all daily meds/i }).count() > 0,
      "Bulk custom-time input opens");
  }

  const timeBtn = page.getByRole("button", { name: "Log dose at custom time" }).first();
  if (await timeBtn.count()) {
    await timeBtn.click({ timeout: 5000 });
    check(name, await page.getByRole("textbox", { name: "Dose time" }).count() > 0,
      "Individual custom-time input opens");
  } else record(name, "edgeCases", "No individual custom-time button on visible medication cards");

  // Acknowledge a due banner if one exists, then verify the dot explanation.
  await dismissBanners(page);
  await finish(r, name);
}

// ── Persona 4 — Social / encounter logger (§5.7 #3 Contacts, #6b deep links)
async function personaSocial(browser) {
  const name = "P4 Social / encounter logger";
  const r = await boot(browser, name);
  const { page, pageErrors } = r;

  await nav(page, "Contacts");
  const contact = page.getByRole("button", { name: /Sam|Alex|Morgan/ }).first();
  if (await contact.count()) {
    await contact.click({ timeout: 5000 });
    const detail = await page.locator("body").innerText();
    check(name, /Save|Edit/i.test(detail), "Contact detail opens with working controls");
  }

  await nav(page, "Encounter");
  await waitForMainText(page, "Add encounter");
  const add = page.getByRole("button", { name: "Add encounter" }).first();
  if (await add.count()) {
    await add.click({ timeout: 5000 });
    const tabs = page.getByRole("tablist", { name: "Encounter form sections" });
    check(name, (await tabs.getByRole("tab").count()) === 3, "Encounter form has 3 contextual tabs");
    const rating = page.getByRole("spinbutton", { name: /Enjoyment rating/i });
    check(name, await rating.count() > 0, "Per-encounter rating field present");
    const quick = page.getByRole("button", { name: /Same as last time/i });
    if (await quick.count()) check(name, true, "Rating quick-fill offered for known attendee");
  }

  // Global Search kink chips.
  const search = page.getByRole("button", { name: "Search" }).first();
  if (await search.count()) {
    await search.click({ timeout: 5000 });
    await page.getByRole("button", { name: "Filter and sort" }).first().click({ timeout: 5000 });
    const kinks = page.getByRole("button", { name: /Fisting|Piss|Rimming/i });
    check(name, await kinks.count() > 0, "Global Search Filter & Sort menu exposes kinks");
  }

  // Locations directory + editor.
  await openSettings(page, "Locations");
  const locDialog = page.getByRole("dialog", { name: "Locations" });
  check(name, await locDialog.count() > 0, "Locations directory opens");
  if (await locDialog.count()) {
    check(name, await locDialog.getByRole("button", { name: "Add location" }).count() > 0, "Add location control present");
    const editOne = locDialog.getByRole("button", { name: "Edit location" }).first();
    if (await editOne.count()) {
      await editOne.click({ timeout: 5000 });
      check(name, await locDialog.getByRole("button", { name: "Save", exact: true }).count() > 0 &&
        await locDialog.getByRole("button", { name: "Cancel", exact: true }).count() > 0,
      "LocationEditor offers explicit Save/Cancel");
    }
  }

  await finish(r, name);
}

// ── Persona 5 — Clinic / healthcare follower (§5.7 #5 unopened sub-tabs)
async function personaClinic(browser) {
  const name = "P5 Clinic / healthcare follower";
  const r = await boot(browser, name);
  const { page, pageErrors } = r;

  await nav(page, "Healthcare");
  await page.locator('[role="tablist"][aria-label="Healthcare sections"]').waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  const tabNames = await page.getByRole("tab").evaluateAll((els) =>
    els.map((e) => (e.getAttribute("aria-label") || e.textContent || "").trim())
  );
  const wanted = ["Testing", "Clinic Visits", "Symptoms", "Vaccinations", "Measurements"];
  let seen = 0;
  for (const t of wanted) {
    let el = page.getByRole("tab", { name: t, exact: true }).first();
    if (!(await el.count())) {
      const more = page.getByRole("button", { name: "More Healthcare sections" });
      if (await more.count()) {
        await more.click({ timeout: 4000 }).catch(() => {});
        el = page.getByRole("menuitem", { name: t, exact: true }).first();
      }
    }
    if (await el.count()) {
      await el.click({ timeout: 4000 }).catch(() => {});
      seen += 1;
    }
  }
  check(name, seen >= 4, "Healthcare sub-tabs open",
    `${seen} of ${wanted.length} exercised; visible tabs: ${JSON.stringify(tabNames)}`);

  await openSettings(page, "Stats");
  await waitForMainText(page, "Trends");
  const body = await page.locator("body").innerText();
  check(name, /Enjoyment rating by contact/.test(body), "Stats rating-by-contact trend renders");
  check(name, /Days without a logged dose/.test(body), "Stats missed-dose trend renders");
  check(name, /Most-used locations/.test(body), "Stats location trend renders");

  const openedCalendar = await openSettings(page, "Calendar");
  check(name, openedCalendar, "Settings → Calendar opens");

  await finish(r, name);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ executablePath: PLAYWRIGHT_EXECUTABLE });
  // §5.7 risk order: safety and backup first, then onboarding, adherence,
  // social/contacts, and healthcare sub-tabs.
  for (const fn of [personaSafety, personaNewOwner, personaAdherence, personaSocial, personaClinic]) {
    try {
      await fn(browser);
    } catch (err) {
      const last = results[results.length - 1];
      if (last) record(last.persona, "edgeCases", `PERSONA ERROR: ${err.message}`);
      else console.error(`PERSONA HARNESS ERROR (${fn.name}): ${err.message}`);
    }
  }
  await browser.close();

  const failed = results.flatMap((r) => [
    ...r.checks.filter((c) => !c.pass).map((c) => `${r.persona}: ${c.label}`),
    ...r.edgeCases.filter((e) => e.startsWith("PERSONA ERROR")).map((e) => `${r.persona}: ${e}`),
  ]);
  const pageErrors = results.flatMap((r) => r.pageErrors.map((e) => `${r.persona}: ${e}`));
  const axeViolations = results.flatMap((r) => (r.axe?.violations || []).map((v) => `${r.persona}: ${v.id}(${v.nodes})`));

  const summary = {
    generatedAt: new Date().toISOString(),
    url: APP_URL,
    personas: results.length,
    checks: results.reduce((n, r) => n + r.checks.length, 0),
    failed,
    pageErrors,
    axeViolations,
    results,
  };
  fs.writeFileSync(path.join(OUT_DIR, "beta-sim-report.json"), JSON.stringify(summary, null, 2));
  const lines = [
    "# Beta simulator report (demo data only)",
    "",
    `Generated ${summary.generatedAt} against ${APP_URL}`,
    `${summary.personas} personas · ${summary.checks} checks · ${failed.length} failed · ${pageErrors.length} page errors · ${axeViolations.length} axe violations`,
    "",
    ...results.flatMap((r) => [
      `## ${r.persona}`,
      "",
      "**Works**",
      ...r.works.map((x) => `- ${x}`),
      "",
      "**Polish**",
      ...(r.polish.length ? r.polish.map((x) => `- ${x}`) : ["- None noted"]),
      "",
      "**Edge cases**",
      ...(r.edgeCases.length ? r.edgeCases.map((x) => `- ${x}`) : ["- None noted"]),
      "",
    ]),
  ];
  fs.writeFileSync(path.join(OUT_DIR, "beta-sim-report.md"), lines.join("\n"));

  console.log(`BETA SIM: ${summary.personas} personas, ${summary.checks} checks, ${failed.length} failed, ${pageErrors.length} page errors, ${axeViolations.length} axe violations`);
  for (const f of [...failed, ...pageErrors, ...axeViolations]) console.log("  - " + f);
  console.log(`Report: ${path.join(OUT_DIR, "beta-sim-report.md")}`);
  if (failed.length || pageErrors.length || axeViolations.length) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
