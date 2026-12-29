// longevity-sim.cjs — 27 Dec 2026, owner-approved honest v1.
//
// PRE-HUMAN LONGEVITY SIMULATION, synthetic private fixtures only.
//
// Why a separate harness: beta-sim.cjs walks 5 personas over the ~96-record
// demo seed. Longevity defects live in data SHAPE and TIME, not click paths.
// This script builds valid SHOS backup JSON from the repositories' own
// DEFAULT_* record shapes, injects it through the REAL Settings → Backup &
// Export → Replace All import UI (no src/ test hooks), and measures:
//
//   V1-A  24-month volume, backup round-trip fidelity, post-import ID counter.
//   V1-B  near-quota attachments, quota alert, restore rollback, expired-Trash
//         byte persistence.
//   V1-C  same-timezone clock jump with setSystemTime (UK DST boundary and
//         ±2 years), day-key due state, Trash 30-day hiding.
//
// Synthetic non-seed_ ids are classified as REAL user data by isDemoData().
// Fixtures and reports stay in SHOS-artifacts/longevity/ OUTSIDE the public
// repo; every scenario uses a fresh BrowserContext, never public fixtures.
//
// Explicit non-claims (device-only): Android OS alarm scheduling, Doze,
// Keystore / Data Key disposal on relock, widgets, FLAG_SECURE, TalkBack.
//
// Run against a production preview build:
//   npm run build && npx vite preview --port 5183   (one terminal)
//   npm run beta:longevity                          (another)
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const parser = require("@babel/parser");

const APP_URL = process.env.SMOKE_TEST_URL || "http://localhost:5183";
const PLAYWRIGHT_EXECUTABLE = process.env.PLAYWRIGHT_EXECUTABLE || undefined;
const ROOT = path.resolve(__dirname, "..");
// Private handoff folder outside the public repo (never inside SHOS/).
const OUT_DIR = path.resolve(__dirname, "..", "..", "SHOS-artifacts", "longevity");
const FIXTURES_DIR = path.join(OUT_DIR, "fixtures");

const results = [];
const start = (name) => {
  results.push({ scenario: name, checks: [], works: [], polish: [], edgeCases: [], diagnostics: {}, pageErrors: [] });
  return results[results.length - 1];
};
function check(scenario, cond, label, detail = "") {
  const r = results.find((x) => x.scenario === scenario);
  r.checks.push({ label, pass: !!cond, detail });
  r[cond ? "works" : "edgeCases"].push(cond ? label : `FAILED: ${label}${detail ? ` — ${detail}` : ""}`);
  return !!cond;
}

// Parse a DEFAULT_* declaration from repository source. All of these are
// static object literals, so evaluating them in Node gives the exact record
// shape the repository itself uses (CLAUDE.md: fixtures from the real shape).
function extractDefault(relFile, name) {
  const src = fs.readFileSync(path.join(ROOT, relFile), "utf8");
  const ast = parser.parse(src, { sourceType: "module", plugins: ["jsx"] });
  let init = null;
  for (const node of ast.program.body) {
    const decls = node.type === "ExportNamedDeclaration" && node.declaration?.type === "VariableDeclaration"
      ? node.declaration.declarations
      : node.type === "VariableDeclaration" ? node.declarations : [];
    for (const d of decls) if (d.id.name === name) init = d.init;
  }
  if (!init || init.type !== "ObjectExpression") throw new Error(`DEFAULT ${name} not found in ${relFile}`);
  const evalNode = (n) => {
    switch (n.type) {
      case "StringLiteral": case "NumericLiteral": case "BooleanLiteral": return n.value;
      case "NullLiteral": return null;
      case "ArrayExpression": return n.elements.filter(Boolean).map(evalNode);
      case "ObjectExpression": {
        const o = {};
        for (const p of n.properties) {
          if (p.type !== "ObjectProperty") continue;
          const k = p.key.name ?? p.key.value;
          o[k] = evalNode(p.value);
        }
        return o;
      }
      case "UnaryExpression": return n.operator === "-" ? -evalNode(n.argument) : evalNode(n.argument);
      default: throw new Error(`Unsupported literal in ${name}.${n.type}`);
    }
  };
  return evalNode(init);
}

const DEFAULTS = {
  contact: extractDefault("src/repositories/contactRepository.js", "DEFAULT_CONTACT"),
  encounter: extractDefault("src/repositories/encounterRepository.js", "DEFAULT_ENCOUNTER"),
  test: extractDefault("src/repositories/testingRepository.js", "DEFAULT_TEST"),
  log: extractDefault("src/repositories/logRepository.js", "DEFAULT_LOG_ENTRY"),
  medication: extractDefault("src/repositories/medicationRepository.js", "DEFAULT_MEDICATION"),
};

// Fake-UTC wall-clock literal, matching dateInputHelpers.js's stored shape.
function storedDay(offsetDays, hour = 9) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(hour)}:00:00.000Z`;
}
function isoDaysAgo(days) {
  return new Date(Date.now() - days * 86400000).toISOString();
}

function backupOf(data) {
  return { schemaVersion: 1, appVersion: "0.3.0", exportedAt: new Date().toISOString(), data };
}

// V1-A: 24 months of synthetic history, repository-native numeric IDs >= 5001
// (above LEGACY_SEED_ID_MAP; avoids seed-ID migration/collision entirely).
function volumeFixture() {
  const medications = [1, 2, 3, 4].map((n) => ({
    ...DEFAULTS.medication,
    id: `med_${5000 + n}`,
    name: `Simulated med ${n}`,
    unit: "tablet",
    usagePattern: "daily",
    dosesPerDay: 1,
    unitsPerDose: 1,
    inventoryTracked: false,
  }));
  const contacts = Array.from({ length: 50 }, (_, i) => ({
    ...DEFAULTS.contact,
    id: `contact_${5001 + i}`,
    name: `Sim Contact ${i + 1}`,
    createdAt: isoDaysAgo(730 - i),
  }));
  const encounters = Array.from({ length: 1000 }, (_, i) => ({
    ...DEFAULTS.encounter,
    id: `encounter_${5001 + i}`,
    date: storedDay(-730 + Math.floor((i / 1000) * 730)),
    attendeeIds: [contacts[i % contacts.length].id],
    locationId: null,
    notes: `Simulated encounter ${i + 1}`,
  }));
  const logs = Array.from({ length: 2000 }, (_, i) => ({
    ...DEFAULTS.log,
    id: `log_${5001 + i}`,
    medicationId: medications[i % medications.length].id,
    type: "dose",
    delta: -1,
    date: storedDay(-730 + Math.floor((i / 2000) * 730), 8 + (i % 10)),
    voided: false,
  }));
  const tests = Array.from({ length: 200 }, (_, i) => ({
    ...DEFAULTS.test,
    id: `test_${5001 + i}`,
    resultDate: storedDay(-730 + Math.floor((i / 200) * 730)),
  }));
  return backupOf({ medications, contacts, encounters, logs, tests });
}

// V1-B: near-quota base64 attachments + expired Trash entries.
function nearQuotaFixture() {
  const chunk = "A".repeat(220 * 1024); // ~220 KB base64 per attachment
  const tests = Array.from({ length: 12 }, (_, i) => ({
    ...DEFAULTS.test,
    id: `test_${6001 + i}`,
    resultDate: storedDay(-i * 10),
    attachments: [{
      id: `attachment_sim_${i + 1}`,
      title: `Simulated scan ${i + 1}`,
      type: "image/png",
      date: storedDay(-i * 10),
      fileDataUrl: `data:image/png;base64,${chunk}`,
      linkedItem: "test",
    }],
  }));
  // 31 days old -> hidden by TrashRepository.getAll(), never purged from disk.
  const trash = Array.from({ length: 6 }, (_, i) => ({
    trashId: `trash_sim_${i + 1}`,
    moduleKey: "encounters",
    record: { ...DEFAULTS.encounter, id: `encounter_${6991 + i}`, notes: "X".repeat(40 * 1024) },
    deletedAt: isoDaysAgo(45 + i),
  }));
  return backupOf({ tests, trash });
}

// V1-C: clock-jump fixture with Trash near/beyond the 30-day cutoff, dated
// relative to the JUMP_TIME we will setSystemTime to (never Node's now), and
// logs spanning the 2027 UK spring-forward DST boundary.
const JUMP_TIME = Date.parse("2027-03-29T01:30:00Z");
function clockFixture() {
  const logs = Array.from({ length: 60 }, (_, i) => ({
    ...DEFAULTS.log,
    id: `log_${7001 + i}`,
    medicationId: "med_7001",
    type: "dose",
    delta: -1,
    date: storedDay(-i * 9),
    voided: false,
  }));
  const medications = [{
    ...DEFAULTS.medication,
    id: "med_7001",
    name: "Simulated daily med",
    unit: "tablet",
    usagePattern: "daily",
    dosesPerDay: 1,
    unitsPerDose: 1,
    inventoryTracked: false,
  }];
  const atJumpMinus = (days) => new Date(JUMP_TIME - days * 86400000).toISOString();
  const trash = [
    { trashId: "trash_sim_recent", moduleKey: "encounters", record: { ...DEFAULTS.encounter, id: "encounter_7901" }, deletedAt: atJumpMinus(3) },
    { trashId: "trash_sim_old", moduleKey: "encounters", record: { ...DEFAULTS.encounter, id: "encounter_7902" }, deletedAt: atJumpMinus(45) },
  ];
  return backupOf({ medications, logs, trash });
}

async function dismissPrompts(page) {
  for (const label of ["Skip", "Not now", "Get started"]) {
    const b = page.getByRole("button", { name: label, exact: true });
    if (await b.count()) await b.first().click({ timeout: 2500 }).catch(() => {});
  }
  // Clear stacked dialogs from the TOP down (Settings, Backup & Export,
  // App Lock prompt) — a lingering Settings dialog otherwise intercepts
  // nav clicks. Bounded, never silent: leaves remaining dialogs visible.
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

async function boot(browser, { installClock = false, timezoneId = "Europe/London" } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId, acceptDownloads: true });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  // Clock.install starts in real-time mode and survives reload; setSystemTime
  // changes Date.now() without firing timer storms or tripping the 8s IDB
  // open timeout. Never pauseAt (freezes IDB/React scheduling).
  if (installClock) await page.clock.install();
  await page.goto(APP_URL, { waitUntil: "networkidle" });
  // Onboarding gates the shell; clear those buttons before waiting for nav.
  for (const label of ["Skip", "Not now", "Get started"]) {
    const b = page.getByRole("button", { name: label, exact: true });
    if (await b.count()) await b.first().click({ timeout: 2500 }).catch(() => {});
  }
  await page.waitForFunction(() => !!document.querySelector('[role="navigation"][aria-label="Main navigation"]'), undefined, { timeout: 20000 });
  await dismissPrompts(page);
  return { context, page, pageErrors };
}

async function nav(page, label, timeout = 5000, { skipDismiss = false } = {}) {
  if (!skipDismiss) await dismissPrompts(page);
  const bar = page.getByRole("navigation", { name: "Main navigation" });
  const tab = bar.getByRole("button", { name: label, exact: true }).first();
  if (!(await tab.count())) throw new Error(`nav("${label}") missing`);
  await tab.click({ timeout });
}

async function closeTopDialog(page, dialogName = null) {
  const top = dialogName
    ? page.getByRole("dialog", { name: dialogName }).first()
    : page.locator('[role="dialog"]').last();
  if (!(await top.count())) return;
  const back = top.getByRole("button", { name: /^(Back|Close|Cancel|Not now)$/i }).first();
  if (await back.count()) await back.click({ timeout: 4000 }).catch(() => {});
  else await page.keyboard.press("Escape").catch(() => {});
}

async function openBackupScreen(page) {
  await dismissPrompts(page);
  await nav(page, "Home");
  // The save-failed alert can mount asynchronously right as we reach for the
  // gear and intercept the click. Clear ONLY that alert here — a generic
  // dismiss would also click Settings' "Back" and close what we just opened.
  await page.waitForTimeout(400);
  const quota = page.getByRole("alert").filter({ hasText: /last change may not have saved/i });
  if (await quota.count()) {
    await quota.getByRole("button", { name: /Dismiss/i }).first().click({ timeout: 3000 }).catch(() => {});
  }
  const gear = page.locator('[data-tour="settings-icon"]').first();
  await gear.click({ timeout: 10000 });
  const settings = page.getByRole("dialog", { name: "Settings" });
  await settings.waitFor({ state: "visible", timeout: 8000 });
  const row = settings.getByRole("button", { name: "Backup & Export", exact: true }).first();
  await row.click({ timeout: 5000 });
  await page.getByRole("dialog", { name: "Backup & Export" }).waitFor({ state: "visible", timeout: 8000 });
}

async function writeFixture(backup, filename) {
  const p = path.join(FIXTURES_DIR, filename);
  fs.writeFileSync(p, JSON.stringify(backup));
  return p;
}

async function importFilePath(page, file, mode = "replace") {
  await openBackupScreen(page);
  const quotaSeen = async () => page.getByRole("alert")
    .filter({ hasText: /last change may not have saved/i })
    .waitFor({ state: "visible", timeout: 1500 }).then(() => true).catch(() => false);
  await page.getByRole("button", { name: "Restore from backup", exact: true }).first().click({ timeout: 5000 });
  const buttonName = mode === "merge" ? "Merge into existing data" : "Replace all data";
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser", { timeout: 8000 }),
    page.getByRole("button", { name: buttonName, exact: true }).click({ timeout: 5000 }),
  ]);
  await chooser.setFiles(file);
  let quotaAlertSeen = await quotaSeen();
  // finishImport calls window.location.reload() on success.
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await page.waitForFunction(() => !!document.querySelector('[role="navigation"][aria-label="Main navigation"]'), undefined, { timeout: 20000 });
  await dismissPrompts(page);
  if (!quotaAlertSeen) quotaAlertSeen = await quotaSeen();
  return { quotaAlertSeen };
}

async function replaceAllImport(page, backup, filename, mode = "replace") {
  return importFilePath(page, await writeFixture(backup, filename), mode);
}

async function exportBackupFile(page, filename) {
  await openBackupScreen(page);
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 20000 }),
    page.getByRole("button", { name: "Export backup", exact: true }).first().click({ timeout: 5000 }),
  ]);
  const out = path.join(FIXTURES_DIR, filename);
  await download.saveAs(out);
  // On Windows the saved file can still be flushing when saveAs() resolves;
  // retry the parse briefly until a valid backup envelope is on disk.
  let data = null;
  for (let i = 0; i < 8; i++) {
    try {
      data = JSON.parse(fs.readFileSync(out, "utf8"));
      if (data && data.schemaVersion <= 1 && data.data && typeof data.data === "object") break;
      data = null;
    } catch { data = null; }
    await new Promise((r) => setTimeout(r, 150));
  }
  if (!data) throw new Error(`exportBackupFile: no valid backup envelope in ${out}`);
  return { path: out, data };
}

async function exportBackup(page, filename) {
  return (await exportBackupFile(page, filename)).data;
}

async function storageChars(page) {
  return page.evaluate(() => Object.keys(localStorage).reduce((n, k) => n + k.length + (localStorage.getItem(k) || "").length, 0));
}

async function quotaAlertVisible(page) {
  return page.getByRole("alert").filter({ hasText: /last change may not have saved/i }).count();
}

// ── V1-A: volume, round-trip, ID counter ──────────────────────────────────
async function scenarioA(browser) {
  const name = "V1-A 24-month volume + round-trip + ID integrity";
  const r = start(name);
  const { context, page, pageErrors } = await boot(browser);
  const fixture = volumeFixture();
  try {
    await replaceAllImport(page, fixture, "volume-in.json");
    const t0 = Date.now();
    const exported = await exportBackup(page, "volume-out.json");
    r.diagnostics.exportMs = Date.now() - t0;
    r.diagnostics.exportBytes = fs.statSync(path.join(FIXTURES_DIR, "volume-out.json")).size;

    for (const key of ["medications", "contacts", "encounters", "logs", "tests"]) {
      const expected = fixture.data[key].length;
      const actual = (exported.data[key] || []).length;
      check(name, actual === expected, `round-trip ${key} count preserved`, `${actual} vs ${expected}`);
    }
    const ids = (exported.data.encounters || []).map((e) => e.id);
    check(name, ids.includes("encounter_5001") && ids.includes("encounter_6000"),
      "round-trip encounter ID fidelity", `${ids.length} ids`);
    check(name, !(exported.data.encounters || []).some((e) => /^seed_/.test(e.id)),
      "no seed IDs introduced by import");

    // Isolated render diagnostics (Batch 0): measure Encounters nav FROM Home
    // (no 1,000-card teardown inside the timer) and Home mount FROM Settings
    // (not from a freshly-unmounted Encounters list). dismissPrompts() runs
    // BEFORE each timer so modal dismissal is never counted as render cost.
    // Full-dataset integrity is asserted from the encrypted export above
    // (1,000 encounters); the DOM count only proves cards actually render and
    // stays valid once the list is paged (no `> 20` page-size coupling).
    await nav(page, "Home");
    await dismissPrompts(page);
    const tEnc = Date.now();
    await nav(page, "Encounter", 15000, { skipDismiss: true });
    await page.waitForFunction(() => (document.body.innerText || "").includes("Simulated encounter"), undefined, { timeout: 15000 }).catch(() => {});
    r.diagnostics.encounterNavMs = Date.now() - tEnc;
    r.diagnostics.encounterCards = await page.locator("text=/Simulated encounter/").count();
    check(name, r.diagnostics.encounterCards > 0 && r.diagnostics.encounterCards <= 40,
      "long Encounters list renders one bounded page", `${r.diagnostics.encounterCards} cards`);
    check(name, r.diagnostics.encounterNavMs < 5000, "Encounters page renders within bound", `${r.diagnostics.encounterNavMs} ms`);
    const showing = await page.getByText(/Showing 40 of 1000 activities/i).count();
    check(name, showing > 0, "paged list reports full-set total");
    const showMore = page.getByRole("button", { name: "Show more", exact: true }).first();
    if (await showMore.count()) {
      const pager = await page.evaluate(() => {
        const btn = [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "Show more");
        const id = btn?.getAttribute("aria-controls");
        return { targetExists: !!(id && document.getElementById(id)), expanded: btn?.getAttribute("aria-expanded"), height: Math.round(btn?.getBoundingClientRect().height || 0) };
      });
      check(name, pager.targetExists && pager.expanded === "false" && pager.height >= 24,
        "Show more has durable aria-controls and >=24px target", JSON.stringify(pager));
      await showMore.click({ timeout: 10000 });
      const afterMore = await page.locator("text=/Simulated encounter/").count();
      check(name, afterMore === 80, "Show more reveals one incremental page", `${afterMore} cards`);
      const showLess = page.getByRole("button", { name: "Show less", exact: true }).first();
      await showLess.click({ timeout: 10000 });
      const afterLess = await page.locator("text=/Simulated encounter/").count();
      check(name, afterLess === 40, "Show less returns to the first page", `${afterLess} cards`);
    }

    // 29 Dec — Testing was the last measured unbounded long list: 200 test
    // rows / 1,730 DOM nodes on this fixture. Same visual-only paging as
    // Encounters: full set still powers counts, search and bulk selection.
    await nav(page, "Healthcare", 15000, { skipDismiss: true });
    await page.waitForFunction(() => (document.body.innerText || "").includes("Untitled test"), undefined, { timeout: 15000 }).catch(() => {});
    r.diagnostics.testingRows = await page.getByText("Untitled test", { exact: true }).count();
    check(name, r.diagnostics.testingRows > 0 && r.diagnostics.testingRows <= 40,
      "long Testing list renders one bounded page", `${r.diagnostics.testingRows} rows`);
    check(name, (await page.getByText(/Showing 40 of 200 tests/i).count()) > 0,
      "paged Testing list reports full-set total");
    const testingMore = page.getByRole("button", { name: "Show more", exact: true }).first();
    if (await testingMore.count()) {
      await testingMore.click({ timeout: 10000 });
      check(name, (await page.getByText("Untitled test", { exact: true }).count()) === 80,
        "Testing Show more reveals one incremental page");
      await page.getByRole("button", { name: "Show less", exact: true }).first().click({ timeout: 10000 });
      check(name, (await page.getByText("Untitled test", { exact: true }).count()) === 40,
        "Testing Show less returns to the first page");
    }

    // Isolated Home mount: park on Healthcare (a real bottom-nav tab with no
    // encounter cards mounted), then click Home and time only Home's render.
    await nav(page, "Healthcare");
    await dismissPrompts(page);
    // Optional one-off CPU profile of Home mount: SHOS_PROFILE_HOME=1 node scripts/longevity-sim.cjs
    const profiler = process.env.SHOS_PROFILE_HOME === "1" ? await page.context().newCDPSession(page) : null;
    if (profiler) {
      await profiler.send("Profiler.enable");
      await profiler.send("Profiler.setSamplingInterval", { interval: 200 });
      await profiler.send("Profiler.start");
    }
    const tHome = Date.now();
    await nav(page, "Home", 15000, { skipDismiss: true });
    const tHomeClick = Date.now();
    r.diagnostics.homeClickActionabilityMs = tHomeClick - tHome;
    // 29 Dec — TYPE.sectionLabel is CSS textTransform: uppercase, so
    // innerText yields "STATUS AT A GLANCE". A case-sensitive marker timed out
    // at exactly 15,000 ms and was misreported as a 15 s Home render; Home
    // actually commits in ~30-130 ms. Match case-insensitively and BOUND it.
    await page.waitForFunction(() => /status at a glance/i.test(document.body.innerText || ""), undefined, { timeout: 15000 }).catch(() => {});
    r.diagnostics.homeRenderMs = Date.now() - tHomeClick;
    r.diagnostics.homeMountMs = Date.now() - tHome;
    check(name, /status at a glance/i.test(await page.evaluate(() => document.body.innerText || "")),
      "Home renders its status section", `${r.diagnostics.homeRenderMs} ms`);
    check(name, r.diagnostics.homeRenderMs < 5000, "Home mount renders within bound", `${r.diagnostics.homeRenderMs} ms`);
    if (profiler) {
      const { profile } = await profiler.send("Profiler.stop");
      const counts = new Map();
      for (const id of profile.samples || []) counts.set(id, (counts.get(id) || 0) + 1);
      const self = new Map();
      for (const n of profile.nodes) {
        const key = `${n.callFrame.functionName || "(anonymous)"} @ ${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber + 1}`;
        self.set(key, (self.get(key) || 0) + (counts.get(n.id) || 0));
      }
      console.log("HOME PROFILE top self samples:");
      for (const [k, v] of [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20)) console.log(" ", v, k);
    }
    r.diagnostics.homeDomNodes = await page.evaluate(() => document.querySelectorAll("*").length);
    r.diagnostics.homeMainTextLen = await page.evaluate(() => (document.querySelector("main")?.innerText || "").length);
    r.diagnostics.storageChars = await storageChars(page);
    check(name, !(await quotaAlertVisible(page)), "no quota alert on 2,000-log dataset");

    // Create one record through the UI and assert the ID counter continues
    // above the imported numeric IDs, never emitting a legacy seed ID.
    // Encounters need only a Title (Contacts has mandatory detail gates).
    // 1,000 unpaginated cards jank the main thread on this 4 GB box; allow
    // a bounded 30s and record that cost as a diagnostic (not a pass/fail).
    await nav(page, "Encounter", 30_000);
    await page.getByRole("button", { name: "Add encounter" }).first().click({ timeout: 30_000 });
    await page.getByRole("textbox", { name: /Title/i }).first().fill("Sim Post Import");
    await page.getByRole("button", { name: "Save", exact: true }).first().click({ timeout: 30_000 });
    await page.waitForTimeout(300);
    const after = await exportBackup(page, "volume-after-create.json");
    const created = (after.data.encounters || []).filter((e) => e.title === "Sim Post Import");
    const newId = created[0]?.id || "";
    check(name, created.length === 1 && /^encounter_600[1-9]$/.test(newId) && !/^seed_/.test(newId),
      "post-import UI create continues above imported ID range", `new id: ${newId}`);
    check(name, (after.data.encounters || []).length === 1001, "UI create added exactly one encounter");
    check(name, pageErrors.length === 0, "no page errors on volume dataset", pageErrors.join(" | "));
  } finally {
    r.pageErrors = [...pageErrors];
    await context.close();
  }
}

// ── V1-B: near-quota, rollback, expired-Trash byte leak ───────────────────
async function scenarioB(browser) {
  const name = "V1-B near-quota + rollback + expired-Trash byte leak";
  const r = start(name);
  const { context, page, pageErrors } = await boot(browser);
  try {
    const fixture = nearQuotaFixture();
    await replaceAllImport(page, fixture, "quota-in.json");
    r.diagnostics.afterImportChars = await storageChars(page);
    const before = await exportBackup(page, "quota-out.json");
    const beforeCount = (before.data.tests || []).length;
    check(name, beforeCount === 12, "12 attachment-bearing tests imported", `${beforeCount}`);
    check(name, (before.data.trash || []).length === 0, "expired Trash hidden from backup JSON");
    check(name, r.diagnostics.afterImportChars > 2_000_000,
      "attachment payload persisted as ciphertext", `${r.diagnostics.afterImportChars} chars`);

    // Trash screen shows no expired items, while their bytes remain on disk.
    await closeTopDialog(page, "Backup & Export"); // leave Backup & Export before using Settings rows
    const settings = page.getByRole("dialog", { name: "Settings" });
    await settings.getByRole("button", { name: "Trash", exact: true }).first().click({ timeout: 5000 });
    await page.getByRole("dialog", { name: "Trash" }).waitFor({ state: "visible", timeout: 8000 });
    const trashText = await page.getByRole("dialog", { name: "Trash" }).innerText();
    check(name, !/Encounter/.test(trashText), "Trash UI hides expired entries", trashText.replace(/\s+/g, " ").slice(0, 160));
    r.diagnostics.trashBytesRetained = await storageChars(page);
    check(name, r.diagnostics.trashBytesRetained < r.diagnostics.afterImportChars,
      "opening Trash reclaims expired bytes (purgeExpired now wired)",
      `${r.diagnostics.trashBytesRetained} vs ${r.diagnostics.afterImportChars} chars`);

    // Second Replace All with a larger payload attempts to exhaust quota.
    const bigger = nearQuotaFixture();
    bigger.data.tests = [...bigger.data.tests, ...Array.from({ length: 14 }, (_, i) => ({
      ...DEFAULTS.test,
      id: `test_${6201 + i}`,
      resultDate: storedDay(-100 - i),
      attachments: [{
        id: `attachment_sim_big_${i + 1}`, title: `Simulated scan big ${i + 1}`,
        type: "image/png", date: storedDay(-100 - i),
        fileDataUrl: "data:image/png;base64," + "B".repeat(220 * 1024), linkedItem: "test",
      }],
    }))];
    const bigResult = await replaceAllImport(page, bigger, "quota-big.json");
    r.diagnostics.afterBigImportChars = await storageChars(page);
    r.diagnostics.quotaAlert = bigResult.quotaAlertSeen ? 1 : 0;
    const after = await exportBackup(page, "quota-after-big.json");
    const afterCount = (after.data.tests || []).length;
    r.diagnostics.afterBigTestCount = afterCount;
    // Quota exhaustion must either land all 26 or roll back cleanly to the
    // pre-restore 12 — never a partial mix. A silent failure with no status
    // explanation would itself be a defect.
    check(name, afterCount === 26 || afterCount === 12,
      "large Replace All landed intact or rolled back cleanly", `${afterCount} tests (12 = rollback)`);
    const status = await page.locator("body").innerText();
    r.diagnostics.importStatusVisible = /Import failed/i.test(status);
    if (afterCount === 12) {
      record(name, "polish", `Quota exhaustion rolled back to 12 tests; visible Import failed status: ${r.diagnostics.importStatusVisible}`);
    }
    check(name, pageErrors.length === 0, "no uncaught page errors under near-quota load", pageErrors.join(" | "));
  } finally {
    r.pageErrors = [...pageErrors];
    await context.close();
  }
}

function record(scenario, bucket, text) {
  const r = results.find((x) => x.scenario === scenario);
  if (r) r[bucket].push(text);
}

// ── V1-C: one same-timezone clock jump ────────────────────────────────────
async function scenarioC(browser) {
  const name = "V1-C same-timezone clock jump (UK DST boundary)";
  const r = start(name);
  const { context, page, pageErrors } = await boot(browser, { installClock: true });
  try {
    await replaceAllImport(page, clockFixture(), "clock-in.json");
    const beforeChars = await storageChars(page);
    r.diagnostics.beforeJumpChars = beforeChars;

    // setSystemTime fires NO timers; a reload + visibilitychange + one 60s
    // runFor triggers one due-check without a months-long timer storm.
    await page.clock.setSystemTime(new Date(JUMP_TIME));
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => !!document.querySelector('[role="navigation"][aria-label="Main navigation"]'), undefined, { timeout: 20000 });
    await dismissPrompts(page);
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await page.clock.runFor(60_000);

    const afterChars = await storageChars(page);
    r.diagnostics.afterJumpChars = afterChars;
    check(name, afterChars >= beforeChars, "clock jump did not reclaim expired Trash bytes",
      `${afterChars} vs ${beforeChars} chars`);

    // Trash read filters on Date.now() - 30 days: the 45-day entry must hide.
    await openBackupScreen(page);
    await closeTopDialog(page, "Backup & Export"); // leave Backup & Export before using Settings rows
    r.diagnostics.openDialogs = await page.locator('[role="dialog"]').evaluateAll((els) =>
      els.map((e) => e.getAttribute("aria-label"))
    );
    const settings = page.getByRole("dialog", { name: "Settings" });
    await settings.getByRole("button", { name: "Trash", exact: true }).first().click({ timeout: 15000 });
    await page.getByRole("dialog", { name: "Trash" }).waitFor({ state: "visible", timeout: 8000 });
    const after = await exportBackup(page, "clock-out.json");
    check(name, (after.data.logs || []).length === 60, "60 historical dose logs survive DST jump", `${(after.data.logs || []).length}`);
    const trashIds = (after.data.trash || []).map((t) => t.trashId);
    check(name, trashIds.length === 1 && trashIds[0] === "trash_sim_recent",
      "expired Trash hidden after 30-day cutoff", JSON.stringify(trashIds));
    check(name, pageErrors.length === 0, "no page errors across DST clock jump", pageErrors.join(" | "));
  } finally {
    r.pageErrors = [...pageErrors];
    await context.close();
  }
}

// ── V2-A: double-merge idempotency ──────────────────────────────────────
async function scenarioD(browser) {
  const name = "V2-A double-merge idempotency";
  const r = start(name);
  const { context, page, pageErrors } = await boot(browser);
  try {
    await replaceAllImport(page, clockFixture(), "v2-base.json");
    const base = await exportBackup(page, "v2-base-out.json");
    const keys = ["medications", "logs", "trash"];
    const baseCounts = Object.fromEntries(keys.map((k) => [k, (base.data[k] || []).length]));
    await importFilePath(page, path.join(FIXTURES_DIR, "v2-base-out.json"), "merge");
    await importFilePath(page, path.join(FIXTURES_DIR, "v2-base-out.json"), "merge");
    const after = await exportBackup(page, "v2-after-merge.json");
    for (const k of keys) {
      const list = after.data[k] || [];
      const ids = list.map((x) => x.id || x.trashId);
      check(name, list.length === baseCounts[k] && new Set(ids).size === ids.length,
        `double merge keeps exact ${k} count and unique ids`, `${list.length} vs ${baseCounts[k]}`);
    }
    check(name, pageErrors.length === 0, "no page errors across double merge", pageErrors.join(" | "));
  } finally {
    r.pageErrors = [...pageErrors];
    await context.close();
  }
}

// ── V2-B: multi-timezone via plaintext backup re-import ────────────────
async function scenarioE(browser) {
  const name = "V2-B multi-timezone via backup re-import";
  const r = start(name);
  const first = await boot(browser, { timezoneId: "Europe/London" });
  let exported = null;
  try {
    const fixture = clockFixture();
    await replaceAllImport(first.page, fixture, "v2-tz-in.json");
    exported = await exportBackupFile(first.page, "v2-tz-london.json");
    // Read the saved private file as the authority (download temp path can be
    // reused by Chromium on Windows between contexts).
    const londonBackup = JSON.parse(fs.readFileSync(exported.path, "utf8"));
    r.diagnostics.londonExportKeys = Object.keys(londonBackup.data || {}).slice(0, 8).join(",");
    r.diagnostics.londonLogCount = (londonBackup.data?.logs || []).length;
    check(name, (londonBackup.data?.logs || []).length === 60,
      "London context exported 60 dated logs", `${(londonBackup.data?.logs || []).length}`);
  } finally {
    first.pageErrors.length && (r.pageErrors.push(...first.pageErrors));
    await first.context.close();
  }
  if (!exported) return;
  const second = await boot(browser, { timezoneId: "America/New_York" });
  try {
    // New BrowserContext + plaintext backup re-import is the supported way to
    // change IANA timezone (raw localStorage transfer loses the IDB CryptoKey).
    await importFilePath(second.page, exported.path, "replace");
    const after = await exportBackup(second.page, "v2-tz-newyork.json");
    const origDates = (JSON.parse(fs.readFileSync(exported.path, "utf8")).data?.logs || []).map((l) => l.date);
    const newDates = (after.data.logs || []).map((l) => l.date);
    check(name, JSON.stringify(newDates) === JSON.stringify(origDates),
      "fake-UTC stored dates unchanged across London -> New York re-import",
      `${newDates.length} vs ${origDates.length} logs`);
    check(name, second.pageErrors.length === 0, "no page errors in New York context", second.pageErrors.join(" | "));
  } finally {
    r.pageErrors.push(...second.pageErrors);
    await second.context.close();
  }
}

async function main() {
  fs.mkdirSync(FIXTURES_DIR, { recursive: true });
  const browser = await chromium.launch({ executablePath: PLAYWRIGHT_EXECUTABLE });
  try {
    for (const fn of [scenarioA, scenarioB, scenarioC, scenarioD, scenarioE]) {
      try { await fn(browser); }
      catch (err) {
        const last = results[results.length - 1];
        if (last) record(last.scenario, "edgeCases", `SCENARIO ERROR: ${err.message}`);
        else console.error(`SCENARIO HARNESS ERROR (${fn.name}): ${err.message}`);
      }
    }
  } finally {
    await browser.close();
  }

  const failed = results.flatMap((r) => r.checks.filter((c) => !c.pass).map((c) => `${r.scenario}: ${c.label}`));
  const pageErrors = results.flatMap((r) => r.pageErrors.map((e) => `${r.scenario}: ${e}`));
  const summary = { generatedAt: new Date().toISOString(), url: APP_URL, scenarios: results.length,
    checks: results.reduce((n, r) => n + r.checks.length, 0), failed, pageErrors, results };
  fs.writeFileSync(path.join(OUT_DIR, "longevity-report.json"), JSON.stringify(summary, null, 2));
  const md = [
    "# Longevity simulator report (synthetic private fixtures only)",
    "",
    `Generated ${summary.generatedAt} against ${APP_URL}`,
    `${summary.scenarios} scenarios · ${summary.checks} checks · ${failed.length} failed · ${pageErrors.length} page errors`,
    "",
    "**Non-claims:** browser-only. Does not verify Android OS alarms, Doze, Keystore / Data Key disposal, widgets, FLAG_SECURE or TalkBack.",
    "",
    ...results.flatMap((r) => [
      `## ${r.scenario}`, "",
      "**Works**", ...r.works.map((x) => `- ${x}`), "",
      "**Polish**", ...(r.polish.length ? r.polish.map((x) => `- ${x}`) : ["- None noted"]), "",
      "**Edge cases**", ...(r.edgeCases.length ? r.edgeCases.map((x) => `- ${x}`) : ["- None noted"]), "",
      "**Diagnostics**", ...Object.entries(r.diagnostics).map(([k, v]) => `- ${k}: ${v}`), "",
    ]),
  ];
  fs.writeFileSync(path.join(OUT_DIR, "longevity-report.md"), md.join("\n"));
  console.log(`LONGEVITY: ${summary.scenarios} scenarios, ${summary.checks} checks, ${failed.length} failed, ${pageErrors.length} page errors`);
  for (const f of [...failed, ...pageErrors]) console.log("  - " + f);
  console.log(`Report: ${path.join(OUT_DIR, "longevity-report.md")}`);
  if (failed.length || pageErrors.length) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
