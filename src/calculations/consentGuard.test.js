import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (p) => readFileSync(join(process.cwd(), p), "utf8");

describe("one-time consent", () => {
  it("is a real affirmative choice stored with a version and date", () => {
    const app = read("src/App.jsx");
    expect(app).toMatch(/yesLabel: "I understand and agree"/);
    expect(app).toMatch(/onlyYes: true/);
    expect(app).toMatch(/dataProcessingConsentVersion: 1/);
    expect(app).toMatch(/dataProcessingConsentAt: new Date\(\)\.toISOString\(\)/);
  });

  it("has an unset default, so an existing install is not silently treated as consented", () => {
    const prefs = read("src/repositories/appPreferencesRepository.js");
    expect(prefs).toMatch(/dataProcessingConsentVersion: 0/);
    expect(prefs).toMatch(/dataProcessingConsentAt: null/);
  });

  it("the privacy policy explains how to withdraw it", () => {
    const policy = read("public/privacy-policy.html");
    expect(policy).toContain("Your one-time choice");
    expect(policy).toMatch(/Reset all app data/);
  });
});
