// 28 Dec 2026 — Stats screen cleanup guard (owner-approved safe first batch).
// The CSV and detailed tiles read e.loads / e.fists / e.kinks, which no
// encounter defines (real fields: loadsCount, fistCount, kinksInvolved), so
// those columns always printed 0. The raw-key Customize checkboxes were
// session-only and never requested.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const src = fs.readFileSync(path.resolve("src/modules/settings/StatsScreen.jsx"), "utf8");

describe("Stats screen honest metrics", () => {
  it("reads real encounter fields for CSV, loads, fists and kinks", () => {
    expect(src).not.toMatch(/\be\.(loads|fists|kinks)\b/);
    expect(src).toMatch(/e\.loadsCount\s*\|\|\s*0/);
    expect(src).toMatch(/e\.fistCount\s*\|\|\s*0/);
    expect(src).toMatch(/e\.kinksInvolved \|\| \[\]\)\.length/);
  });

  it("labels the date range honestly and drops the raw-key Customize checkboxes", () => {
    expect(src).toMatch(/aria-label="Encounter date range"/);
    expect(src).toMatch(/Activity only/);
    expect(src).not.toMatch(/setShowCustomize/);
    expect(src).not.toMatch(/\["encounters", "testing", "healthcare"/);
  });

  it("group-by location falls back to saved place strings when no registry id exists", () => {
    expect(src).toMatch(/e\.locationId \|\| e\.location \|\| e\.temporaryLocation/);
  });
});
