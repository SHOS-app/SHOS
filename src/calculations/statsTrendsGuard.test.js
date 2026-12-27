// statsTrendsGuard.test.js — 27 Dec 2026 deterministic Stats trends.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const src = readFileSync(path.join(process.cwd(), "src/modules/settings/StatsScreen.jsx"), "utf8");

describe("Stats renders the three new deterministic trends", () => {
  it("wires rating-by-contact, missed-dose and location trends with Anonymise masking", () => {
    expect(src).toContain("getRatingTrendByContact(encounters, contacts");
    expect(src).toContain("getMissedDoseTrend(medications)");
    expect(src).toContain("getLocationTrend(encounters, clinicVisits");
    expect(src).toContain("anonymise ? () => ANONYMISED : undefined");
    expect(src).toContain("anonymise ? () => ANONYMISED : (id) => locations.find");
  });

  it("labels each trend honestly as descriptive/estimated", () => {
    expect(src).toContain("Average per-encounter rating");
    expect(src).toContain("An estimate of missed days, not a clinical judgement");
    expect(src).toContain("Saved places referenced by encounters and clinic visits");
    expect(src).not.toMatch(/https?:\/\//); // no outbound analysis API
  });
});
