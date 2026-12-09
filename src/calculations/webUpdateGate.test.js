import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { shouldCheckUpdatesWeb } from "./webUpdateGate.js";

describe("web update-check gate", () => {
  it("allows the check with the default preference", () => {
    expect(shouldCheckUpdatesWeb({})).toBe(true);
    expect(shouldCheckUpdatesWeb({ updateCheckEnabled: true })).toBe(true);
  });

  it("refuses the check when the user turned it off", () => {
    expect(shouldCheckUpdatesWeb({ updateCheckEnabled: false })).toBe(false);
  });

  it("refuses on native and in dev regardless of preference", () => {
    expect(shouldCheckUpdatesWeb({ updateCheckEnabled: true }, { isNative: true })).toBe(false);
    expect(shouldCheckUpdatesWeb({ updateCheckEnabled: true }, { isDev: true })).toBe(false);
    expect(shouldCheckUpdatesWeb({ updateCheckEnabled: false }, { isNative: true })).toBe(false);
  });

  it("both web fetches in App are behind the gate", () => {
    const src = readFileSync(join(process.cwd(), "src", "App.jsx"), "utf8");
    // Anti-vacuity: the two outbound paths still exist in the file.
    expect(src).toContain("version.json");
    expect(src).toContain("api.github.com/repos/SHOS-app/SHOS/releases/latest");
    // One call in each of the two effects.
    expect(src.match(/shouldCheckUpdatesWeb\(prefs/g) || []).toHaveLength(2);
  });
});
