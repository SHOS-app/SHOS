// navAccentLiveGuard.test.js — 10 Dec 2026.
// TABS is a module-level array whose `accent` fields are string copies of
// ACCENTS.* taken before applyRealAccentOverrides() runs. The real bottom
// nav must read the LIVE value; the decoy nav deliberately keeps the
// static copy so a duress screen cannot disclose personalisation.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const src = readFileSync(path.join(process.cwd(), "src", "App.jsx"), "utf8");

describe("bottom nav accent colours", () => {
  it("resolves from live ACCENTS, not the module-load tab.accent copy", () => {
    const start = src.indexOf("function resolveTabAccent");
    expect(start, "resolveTabAccent not found in App.jsx").toBeGreaterThan(-1);
    const body = src.slice(start, src.indexOf("\n}", start));
    expect(body).toMatch(/ACCENTS\[overrideKey\]/);
    expect(body).not.toMatch(/if \(!darkMode\) return tab\.accent/);
  });

  it("maps the Encounter tab to the real encounters override key", () => {
    expect(src).toMatch(/TAB_ACCENT_KEYS = \{ activity: "encounters" \}/);
  });

  it("keeps the decoy nav on static default colours on purpose", () => {
    expect(src).toMatch(/color: tab === t\.key \? t\.accent : N\.textDisabled/);
  });
});
