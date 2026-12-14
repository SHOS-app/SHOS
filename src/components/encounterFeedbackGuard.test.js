// encounterFeedbackGuard.test.js — 14 Dec 2026 owner feedback.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { minimumLoads } from "../calculations/encounterLoads";

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");
const enc = read("src/modules/SHOS_Encounters_Prototype.jsx");
const repo = read("src/repositories/encounterRepository.js");

describe("encounter type options", () => {
  it("offers Quickie and keeps Other with a free-text field", () => {
    expect(repo).toMatch(/ENCOUNTER_TYPE_OPTIONS = \[[^\]]*"Quickie"/);
    expect(repo).toContain("encounterTypeOther: \"\"");
    expect(enc).toContain('form.encounterType === "Other"');
    expect(enc).toContain("encounters.encounterTypeOther");
  });
});

describe("date picker weekday", () => {
  it("shows a weekday before a date is chosen", () => {
    expect(enc).toContain('return inputVal ? weekday : `Today, ${weekday}`;');
  });
});

describe("minimum loads from sites", () => {
  it("counts one site for me and one for my partner as two", () => {
    expect(minimumLoads(["Internal - Mouth"], ["Internal - Ass"])).toBe(2);
  });

  it("ignores the Didn't happen sentinel", () => {
    expect(minimumLoads(["Didn't happen"], [])).toBe(0);
    expect(minimumLoads(["Internal - Mouth", "Didn't happen"], [])).toBe(1);
  });

  it("is only a hint, never an auto-write", () => {
    expect(enc).toContain("minimumLoads(form.whereICame, form.whereHeCame)");
    expect(enc).toContain("encounters.useMinimum");
  });
});

describe("global device-clock preference", () => {
  it("is on by default and surfaced in Preferences", () => {
    const prefs = read("src/repositories/appPreferencesRepository.js");
    const settings = read("src/modules/settings/PreferencesScreen.jsx");
    expect(prefs).toContain("autoDeviceTimezone: true");
    expect(settings).toContain("DeviceTimezoneToggleCard");
    expect(settings).toContain('aria-checked={auto}');
  });

  it("hides the per-record override while automatic is on", () => {
    const field = read("src/components/TimezoneOverrideField.jsx");
    expect(field).toContain("prefs.autoDeviceTimezone !== false");
    expect(field).toContain("preferences.timezoneAutoLine");
    expect(field).toContain("autoSelected ?? (value == null)");
  });

  it("preserves the automatic choice across a save", () => {
    expect(repo).toContain("tzAuto: true");
    expect(enc).toContain("autoSelected={form.tzAuto !== false}");
    expect(enc).toContain('set("tzAuto")(v == null)');
  });
});
