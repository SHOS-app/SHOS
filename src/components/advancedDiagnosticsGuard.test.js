// advancedDiagnosticsGuard.test.js — 28 Dec 2026 owner-approved diagnostics tidy.
// The Developer diagnostics bay (~2,000 lines, built after real data scares)
// now sits behind a clearly labelled "Advanced / diagnostics" disclosure in
// everyday Settings, while Settings search still opens it directly. One smoke
// flow ("diagnostics-fire-drill") plants a broken reference and drives the
// orphan check, anomaly scan and error log end-to-end so the safety equipment
// is actually exercised, not just source-guarded.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");

describe("Advanced / diagnostics door", () => {
  it("Settings has a labelled disclosure gating the Developer tools row", () => {
    const settings = read("src/modules/SHOS_Settings_Prototype.jsx");
    expect(settings).toMatch(/const \[showAdvanced, setShowAdvanced\] = useState\(false\)/);
    expect(settings).toContain('<SettingsRow icon={Database} label="Advanced / diagnostics"');
    expect(settings).toContain("onClick={() => setShowAdvanced((v) => !v)}");
    expect(settings).toMatch(/\{showAdvanced && \([\s\S]*?<SettingsRow icon=\{Database\} label="Developer tools"/);
    expect(settings).toContain('t("settings.advancedDesc",');
  });

  it("Settings search still reaches Developer tools directly", () => {
    const settings = read("src/modules/SHOS_Settings_Prototype.jsx");
    expect(settings).toContain('{ label: "Developer tools", screen: "devtools"');
  });

  it("both English dictionaries carry the disclosure description", () => {
    for (const f of ["src/i18n/en.json", "src/i18n/en-US.json"]) {
      const dict = JSON.parse(read(f));
      expect(dict.settings.advancedDesc, f).toMatch(/integrity checks and the error log/);
    }
  });
});

describe("developer diagnostics fire drill", () => {
  it("every smoke flow that opens Developer tools passes through the Advanced door", () => {
    const smoke = read("scripts/smoke-test.cjs");
    const doorClicks = (smoke.match(/Advanced \/ diagnostics/g) || []).length;
    // Four pre-existing Developer-tools entry points plus the new fire drill.
    expect(doorClicks).toBe(5);
    expect(smoke).toContain('await run("diagnostics-fire-drill", () => testDiagnosticsFireDrill(browser))');
  });

  it("the fire drill plants a fault, drives the checks and exercises the error log", () => {
    const smoke = read("scripts/smoke-test.cjs");
    const fn = smoke.slice(smoke.indexOf("async function testDiagnosticsFireDrill"));
    expect(fn).toContain("ghost_contact_999");
    expect(fn).toContain('name: "Check again", exact: true');
    expect(fn).toContain('name: "Check records again", exact: true');
    expect(fn).toContain('name: "Toggle broken references"');
    expect(fn).toContain('name: "Error log"');
    expect(fn).toContain('name: "Report a problem"');
    expect(fn).toContain("Save note");
    expect(fn).toContain("Copy error report");
    expect(fn).toContain("Export error log");
  });
});
