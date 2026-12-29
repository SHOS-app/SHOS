// tabletViewportGuard.test.js — 29 Dec 2026 "contained wide-screen polish".
// Owner chose to reuse existing desktop grid branches on tablets (820x1180
// portrait, 1024x768 landscape) rather than a two-pane redesign. The audit
// found a real WCAG AA contrast failure on Contacts' Incomplete badge at
// those widths (ACTION.red #d93838 on #f0edec = 3.94:1), fixed with the
// existing text-safe T.actionRedText token.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (p) => fs.readFileSync(path.resolve(p), "utf8");

describe("tablet wide-screen contracts", () => {
  it("activates the existing desktop branches at 820px without changing the phone path", () => {
    const src = read("src/calculations/responsive.js");
    expect(src).toMatch(/export const DESKTOP_WIDTH_THRESHOLD = 820;/);
    expect((src.match(/window\.innerWidth >= DESKTOP_WIDTH_THRESHOLD/g) || [])).toHaveLength(2);
  });

  it("Contacts' Incomplete warning text uses the text-safe red token", () => {
    const src = read("src/modules/SHOS_Contacts_Prototype.jsx");
    expect(src).toMatch(/color: T\.actionRedText, border: `1px solid \$\{T\.actionRedText\}`[^>]*>\{tr\("contacts\.incomplete"/);
    expect(src).toMatch(/color: T\.actionRedText, lineHeight: 1\.35/);
    expect(read("src/calculations/designTokens.js")).toMatch(/red: "#C02020"/);
  });

  it("tablet parity audits both shapes across all five main screens with axe via evaluate", () => {
    const sim = read("scripts/tablet-parity.cjs");
    expect(sim).toContain('{ name: "820x1180", width: 820, height: 1180 }');
    expect(sim).toContain('{ name: "1024x768", width: 1024, height: 768 }');
    for (const screen of ["Home", "Contacts", "Encounter", "Medication", "Healthcare"]) {
      expect(sim, screen).toContain(`"${screen}"`);
    }
    expect(sim).toContain("await page.evaluate(AXE_SOURCE)");
    expect(sim).toContain("document.documentElement.scrollWidth > w + 1");
  });
});
