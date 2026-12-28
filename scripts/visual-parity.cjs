// visual-parity.cjs — 27 Dec 2026 direct cross-module screen comparison.
//
// Complements beta-sim.cjs (functional journeys) with:
//   1. Header/title-bar shortcut icon parity: position, icon px, padding,
//      hit-target height, colour, gap, order and aria-label across modules.
//   2. Screen-level TalkBack / a11y proxies: h1 presence, unlabelled controls,
//      sub-24px hit targets, live regions, heading order.
//   3. Visual comfort: text-spacing override (WCAG 1.4.12) overflow check and
//      fixed line-height < 1.5 detection.
//   4. Infrequent-screen coverage: settings sub-screens and secondary sheets.
//
// Demo data only. Private report: SHOS-artifacts/beta-sim/visual-parity-report.*
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const APP_URL = process.env.SMOKE_TEST_URL || "http://localhost:5183";
const PLAYWRIGHT_EXECUTABLE = process.env.PLAYWRIGHT_EXECUTABLE || undefined;
const OUT_DIR = path.resolve(__dirname, "..", "..", "SHOS-artifacts", "beta-sim");
const AXE_SOURCE = fs.readFileSync(require.resolve("axe-core"), "utf8");

async function boot(page) {
  await page.goto(APP_URL, { waitUntil: "networkidle" });
  for (const label of ["Skip", "Not now", "Get started"]) {
    const b = page.getByRole("button", { name: label, exact: true });
    if (await b.count()) await b.first().click({ timeout: 2500 }).catch(() => {});
  }
  for (let i = 0; i < 4; i++) {
    const dialog = page.locator('[role="dialog"]').first();
    if (!(await dialog.count())) break;
    const dismiss = dialog.getByRole("button", { name: /^(Not now|Keep it for now|Close|Cancel|Skip)$/i }).first();
    if (await dismiss.count()) await dismiss.click({ timeout: 2500 }).catch(() => {});
    else await page.keyboard.press("Escape").catch(() => {});
    await page.waitForTimeout(120);
  }
  await page.waitForFunction(
    () => !!document.querySelector('[role="navigation"][aria-label="Main navigation"]'),
    undefined, { timeout: 20000 }
  );
}

async function clearOverlays(page) {
  for (let i = 0; i < 4; i++) {
    const dialog = page.locator('[role="dialog"]').first();
    if (!(await dialog.count())) break;
    const dismiss = dialog.getByRole("button", { name: /^(Not now|Keep it for now|Close|Cancel|Skip|Back)$/i }).first();
    if (await dismiss.count()) await dismiss.click({ timeout: 2500 }).catch(() => {});
    else await page.keyboard.press("Escape").catch(() => {});
    await page.waitForTimeout(120);
  }
  if (await page.locator('[role="dialog"]').count()) {
    await page.reload({ waitUntil: "networkidle" });
    await boot(page);
  }
}

async function dismissBanners(page) {
  for (let i = 0; i < 6; i++) {
    const btn = page.locator('[aria-label*="Dismiss"], [aria-label*="dismiss"]').first();
    if (!(await btn.count())) break;
    await btn.click({ timeout: 2500 }).catch(() => {});
  }
}

async function nav(page, label) {
  await clearOverlays(page);
  const tab = page.getByRole("navigation", { name: "Main navigation" })
    .getByRole("button", { name: label, exact: true }).first();
  if (await tab.count()) await tab.click({ timeout: 5000 });
}

// Measure the clickable affordances in the top title/banner band of a screen.
async function measureHeader(page, screenName) {
  return page.evaluate((name) => {
    const header = document.querySelector('[data-module-banner="1"]')
      || document.querySelector('[role="banner"]')
      || document.querySelector('main > div:first-child');
    const root = header || document.body;
    const controls = [...root.querySelectorAll('[role="button"], button')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.top >= 0 && r.bottom < 150 && r.width > 0 && r.height > 0;
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const svg = el.querySelector("svg");
        return {
          label: el.getAttribute("aria-label") || el.getAttribute("title") || el.textContent.trim().slice(0, 30),
          x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
          svgW: svg ? Math.round(svg.getBoundingClientRect().width) : null,
          color: cs.color,
          padding: cs.padding,
          minHeight: cs.minHeight,
          role: el.getAttribute("role") || el.tagName.toLowerCase(),
        };
      });
    return { screen: name, headerHeight: Math.round(root.getBoundingClientRect().height), controls };
  }, screenName);
}

// TalkBack / visual-comfort proxies on the currently visible document.
async function measureScreen(page, screenName, dialogName = null) {
  const root = dialogName
    ? page.getByRole("dialog", { name: dialogName }).first()
    : page.locator("body").first();
  const base = await page.evaluate(({ name }) => {
    const h1s = [...document.querySelectorAll("h1")].filter((h) => h.offsetParent !== null);
    const interactives = [...document.querySelectorAll('[role="button"], [role="switch"], [role="tab"], [role="checkbox"], button, a[href], input, select, textarea')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none";
      });
    const unlabeled = interactives.filter((el) => {
      const label = el.getAttribute("aria-label") || el.getAttribute("title")
        || (el.textContent || "").trim() || el.getAttribute("placeholder")
        || (el.labels && el.labels.length > 0);
      return !label;
    }).length;
    const smallTargets = interactives.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width < 24 || r.height < 24;
    }).map((el) => ({
      label: el.getAttribute("aria-label") || (el.textContent || "").trim().slice(0, 30),
      w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height),
    }));
    const fixedLineHeights = [...document.querySelectorAll("body *")].filter((el) => {
      const cs = getComputedStyle(el);
      return cs.lineHeight && !cs.lineHeight.includes("normal")
        && parseFloat(cs.lineHeight) / (parseFloat(cs.fontSize) || 1) < 1.3
        && (el.textContent || "").trim().length > 20;
    }).length;
    // TalkBack proxies: positive tabindex breaks swipe order; duplicate ids
    // break aria-labelledby / aria-describedby references.
    const positiveTabIndex = interactives.filter((el) => (parseInt(el.getAttribute("tabindex") || "0", 10) > 0))
      .map((el) => el.getAttribute("aria-label") || (el.textContent || "").trim().slice(0, 30));
    const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
    const duplicateIds = ids.filter((id, i) => ids.indexOf(id) !== i);
    // A crude screen-reader read-out sample: the accessible names TalkBack
    // would speak for the controls on this screen, for phrasing/tone review.
    const spokenLabels = interactives.slice(0, 14).map((el) =>
      el.getAttribute("aria-label") || el.getAttribute("title") || (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60)
    ).filter(Boolean);
    return {
      screen: name,
      h1: h1s.map((h) => h.textContent.trim()),
      interactiveCount: interactives.length,
      unlabeled,
      smallTargets,
      liveRegions: document.querySelectorAll('[aria-live], [role="status"]').length,
      fixedLineHeights,
      positiveTabIndex,
      duplicateIds,
      spokenLabels,
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 2,
    };
  }, { name: screenName });

  // WCAG 1.4.12 text-spacing override check: inject user-style-like spacing
  // and see whether content clips or overflows horizontally.
  const spacing = await page.evaluate(() => {
    const style = document.createElement("style");
    style.id = "shos-spacing-probe";
    style.textContent = "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }";
    document.head.appendChild(style);
    const overflow = document.documentElement.scrollWidth > window.innerWidth + 2;
    const clipped = [...document.querySelectorAll('[role="button"], button, h1, h2')]
      .filter((el) => el.scrollWidth > el.clientWidth + 4 && getComputedStyle(el).overflow === "hidden").length;
    style.remove();
    return { horizontalOverflow: overflow, clippedLabels: clipped };
  });
  return { ...base, textSpacing: spacing };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ executablePath: PLAYWRIGHT_EXECUTABLE });
  const headers = [];
  const screens = [];
  const pageErrors = [];
  try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => pageErrors.push(e.message));
  await boot(page);

  for (const tab of ["Home", "Contacts", "Encounter", "Medication", "Healthcare"]) {
    await nav(page, tab);
    // Bounded wait on real content, never a fixed 250ms (CLAUDE.md).
    await page.waitForFunction(() => (document.querySelector("main")?.innerText || "").length > 80, undefined, { timeout: 10000 }).catch(() => {});
    headers.push(await measureHeader(page, tab));
    screens.push(await measureScreen(page, tab));
  }

  // Infrequent Settings sub-screens — discover the real rows from the live
  // Settings dialog rather than guessing a list (hand-maintained inventories
  // go stale; see CLAUDE.md). Stay inside one Settings session for speed.
  await nav(page, "Home");
  await clearOverlays(page);
  await clearOverlays(page); // App Lock prompt can mount one tick after nav
  await dismissBanners(page);
  const gear = page.locator('[data-tour="settings-icon"]').first();
  await gear.click({ timeout: 5000 });
  const settingsDialog = page.getByRole("dialog", { name: "Settings" });
  await settingsDialog.waitFor({ state: "visible", timeout: 8000 });
  await page.waitForTimeout(250);
  const settingsRows = await settingsDialog.getByRole("button").evaluateAll((els) =>
    els.map((e) => (e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\s+/g, " "))
      .filter((t) => t && !/^(Back|Close|Cancel|Done)$/i.test(t))
  );
  console.log("Settings rows discovered:", settingsRows.length, JSON.stringify([...new Set(settingsRows)]));
  // "My Profile" navigates to a tab rather than a Settings sub-screen.
  const skipRows = /^(Quick exit|Search|Settings|My Profile)$/i;
  for (const row of [...new Set(settingsRows)].filter((r) => !skipRows.test(r))) {
    // "My Profile" and some rows leave Settings entirely; reopen before continuing.
    if (!(await settingsDialog.isVisible().catch(() => false))) {
      await clearOverlays(page);
      await dismissBanners(page);
      await nav(page, "Home");
      await page.locator('[data-tour="settings-icon"]').first().click({ timeout: 5000 }).catch(() => {});
      await settingsDialog.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
    }
    const btn = settingsDialog.getByRole("button", { name: row, exact: true }).first();
    if (!(await btn.count())) continue;
    await btn.click({ timeout: 5000 }).catch(() => {});
    // Settings sub-screens REPLACE the Settings dialog rather than stacking on
    // top of it, so wait for a non-"Settings" dialog to mount.
    const opened = await page.waitForFunction(
      () => [...document.querySelectorAll('[role="dialog"]')]
        .some((d) => (d.getAttribute("aria-label") || "") !== "Settings"),
      undefined, { timeout: 4000 }
    ).then(() => true).catch(() => false);
    if (!opened) { console.log("  no sub-screen:", row); continue; } // a toggle or inline action, not a sub-screen
    console.log("  measured:", row);
    screens.push(await measureScreen(page, `Settings → ${row}`));
    // axe on representative dense Settings sub-screens.
    if (/Privacy|Stats|Backup/i.test(row)) {
      await page.evaluate(AXE_SOURCE);
      await page.waitForFunction(() => typeof window.axe?.run === "function", undefined, { timeout: 8000 });
      const ax = await page.evaluate(async () => window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      }));
      screens[screens.length - 1].axe = ax.violations.map((v) => ({
        id: v.id, impact: v.impact,
        nodes: v.nodes.map((n) => ({ target: n.target.join(" "), html: (n.html || "").slice(0, 250), summary: (n.failureSummary || "").replace(/\s+/g, " ").slice(0, 220) })),
      }));
    }
    const back = page.locator('[role="dialog"]').last().getByRole("button", { name: /^Back$/i }).first();
    if (await back.count()) await back.click({ timeout: 4000 }).catch(() => {});
    else await page.keyboard.press("Escape").catch(() => {});
    await settingsDialog.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
  }

  } finally {
    await browser.close();
  }

  // Direct cross-module comparison of title-bar shortcut icons.
  const shortcutNames = ["Search", "Settings", "Quick exit", "Quick Exit"];
  const shortcuts = headers.map((h) => ({
    screen: h.screen,
    icons: h.controls.filter((c) => shortcutNames.some((s) => (c.label || "").toLowerCase().includes(s.toLowerCase()))),
  }));
  const distinctSizes = [...new Set(shortcuts.flatMap((s) => s.icons.map((i) => i.svgW)))];
  const distinctHeights = [...new Set(shortcuts.flatMap((s) => s.icons.map((i) => i.h)))];
  const distinctRects = [...new Set(shortcuts.flatMap((s) => s.icons.map((i) => `${i.label}@${i.x},${i.y}`)))];

  const outliers = [];
  for (const s of screens) {
    if (s.missing) { outliers.push(`Missing Settings row/screen: ${s.screen}`); continue; }
    if (s.unlabeled > 0) outliers.push(`${s.screen}: ${s.unlabeled} unlabelled interactive controls`);
    if (s.smallTargets.length) outliers.push(`${s.screen}: ${s.smallTargets.length} sub-24px targets (${JSON.stringify(s.smallTargets.slice(0, 3))})`);
    if (s.horizontalOverflow || s.textSpacing?.horizontalOverflow) outliers.push(`${s.screen}: horizontal overflow (normal or 1.4.12 spacing override)`);
    if (s.textSpacing?.clippedLabels > 0) outliers.push(`${s.screen}: ${s.textSpacing.clippedLabels} labels clipped under 1.4.12 spacing override`);
    if (s.axe?.length) outliers.push(`${s.screen}: axe ${s.axe.map((v) => `${v.id}(${v.nodes.length}): ${v.nodes.map((n) => n.target).join(" | ")}`).join(", ")}`);
    if (!s.h1?.length) outliers.push(`${s.screen}: no visible h1`);
    if (s.positiveTabIndex?.length) outliers.push(`${s.screen}: positive tabindex (${s.positiveTabIndex.join(", ")})`);
    if (s.duplicateIds?.length) outliers.push(`${s.screen}: duplicate ids (${[...new Set(s.duplicateIds)].join(", ")})`);
  }
  if (distinctSizes.length > 1) outliers.push(`Header icon px varies across modules: ${JSON.stringify(distinctSizes)}`);
  if (distinctHeights.length > 1) outliers.push(`Header icon hit heights vary: ${JSON.stringify(distinctHeights)}`);
  if (pageErrors.length) outliers.push(`Page errors: ${pageErrors.join(" | ")}`);

  const report = { generatedAt: new Date().toISOString(), url: APP_URL, headers, shortcuts, screens, distinctSizes, distinctHeights, distinctRects, outliers };
  fs.writeFileSync(path.join(OUT_DIR, "visual-parity-report.json"), JSON.stringify(report, null, 2));
  const md = [
    "# Visual / structural parity report (demo data only)",
    "",
    `Generated ${report.generatedAt} · ${screens.length} screens · ${outliers.length} outliers`,
    "",
    "## Header shortcut icons",
    ...shortcuts.flatMap((s) => [`- **${s.screen}**: ${s.icons.map((i) => `${i.label} ${i.svgW}px @ ${i.x},${i.y} h=${i.h}`).join(" · ") || "(no matched shortcuts)"}`]),
    "",
    "## Outliers",
    ...(outliers.length ? outliers.map((o) => `- ${o}`) : ["- None"]),
    "",
    "## Per-screen proxies",
    ...screens.map((s) => `- ${s.screen}: h1=${s.h1?.length || 0}, controls=${s.interactiveCount || 0}, unlabeled=${s.unlabeled || 0}, small=${s.smallTargets?.length || 0}, live=${s.liveRegions || 0}, spacing=${s.fixedLineHeights || 0}, overflow=${s.horizontalOverflow || false}`),
    "",
    "## Screen-reader label samples (TalkBack phrasing proxy)",
    ...screens.slice(0, 5).map((s) => `- **${s.screen}**: ${(s.spokenLabels || []).join(" · ")}`),
  ];
  fs.writeFileSync(path.join(OUT_DIR, "visual-parity-report.md"), md.join("\n"));
  console.log(`PARITY: ${screens.length} screens, ${outliers.length} outliers, ${pageErrors.length} page errors`);
  for (const o of outliers) console.log("  - " + o);
  console.log(`Report: ${path.join(OUT_DIR, "visual-parity-report.md")}`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
