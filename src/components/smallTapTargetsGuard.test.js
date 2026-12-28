// smallTapTargetsGuard.test.js — 28 Dec 2026
// WCAG 2.5.8: pins the highest-count sub-24px target families found by
// scripts/visual-parity.cjs (23 screens, 23 outlier screens).
import fs from "fs";
import path from "path";
import { describe, it, expect } from "vitest";

const read = (p) => fs.readFileSync(path.resolve(process.cwd(), "src", p), "utf8");
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.jsx$/.test(e.name)) out.push(p);
  }
  return out;
}

describe("small tap target families raised to >=24px", () => {
  it("every Back chevron has a 44px hit target", () => {
    const files = walk(path.resolve(process.cwd(), "src"));
    const offenders = [];
    for (const f of files) {
      for (const line of read(path.relative(path.resolve(process.cwd(), "src"), f)).split("\n")) {
        if (line.includes("<ChevronLeft size={22}") && !line.includes("padding: 11")) offenders.push(path.basename(f));
      }
    }
    expect(offenders, "Back chevrons without 44px target").toEqual([]);
  }, 20_000);

  it("global banner and demo-banner text actions clear 24px", () => {
    expect(read("App.jsx")).toMatch(/aria-label="Export backup"[\s\S]{0,400}minHeight: 28/);
    expect(read("App.jsx")).toMatch(/aria-label="Refresh page"[\s\S]{0,400}minHeight: 28/);
    const home = read("modules/SHOS_Home_Prototype.jsx");
    expect(home).toMatch(/aria-label="Clear the demo data"[\s\S]{0,300}minHeight: 28/);
  });

  it("Resources edit pencil, Contacts favourite star and compact chips clear 24px", () => {
    expect(read("modules/settings/ResourcesScreen.jsx")).toMatch(/size=\{16\}[\s\S]{0,140}padding: 4, boxSizing: "content-box"/);
    const contacts = read("modules/SHOS_Contacts_Prototype.jsx");
    expect(contacts).toMatch(/minWidth: 26, minHeight: 26/);
    expect(contacts).toMatch(/aria-label=\{selectMode \?[\s\S]{0,450}minHeight: 28/);
  });

  it("28 Dec sweep: status dots, Select toggles, info swatches and chevrons clear 24px", () => {
    const contacts = read("modules/SHOS_Contacts_Prototype.jsx");
    expect(contacts).toMatch(/Active contact, tap for details[\s\S]{0,250}width: 24, height: 24, marginTop: -8/);
    expect(contacts).toMatch(/Contact methods — tap for details[\s\S]{0,450}minWidth: 24, minHeight: 24/);
    const encounters = read("modules/SHOS_Encounters_Prototype.jsx");
    expect(encounters).toMatch(/minHeight: 24, display: "inline-flex", alignItems: "center", marginTop: -4/);
    expect(encounters).toMatch(/aria-label="Dismiss PrEP coverage note"[\s\S]{0,300}width: 24, height: 24/);
    const med = read("modules/SHOS_Medication_Dashboard_Prototype.jsx");
    expect(med).toMatch(/minHeight: 24, display: "inline-flex", alignItems: "center", marginTop: -4/);
    expect(med).toMatch(/role="tab"[\s\S]{0,400}minWidth: 24/);
    const stats = read("modules/settings/StatsScreen.jsx");
    expect(stats).toMatch(/More information[\s\S]{0,300}width: 24, height: 24, margin: -4/);
    const design = read("modules/settings/DesignScreen.jsx");
    expect(design).toMatch(/Customise \{label\} colour[\s\S]{0,500}width: 24, height: 24, margin: -4/);
    const calendar = read("modules/settings/CalendarScreen.jsx");
    expect(calendar).toMatch(/padding: 2, boxSizing: "content-box", margin: -2[\s\S]{0,300}aria-label="Previous month"/);
  }, 30_000);
});
