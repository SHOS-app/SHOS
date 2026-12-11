// ownerFixes11DecGuard.test.js — owner report, 11 Dec 2026.
// Source-level guards for fixes that are wiring/placement, not pure maths:
// a raw input that stored an InputEvent, two theme tokens that did not exist,
// an off-centre derived chip, misplaced form fields, and two list behaviours.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const src = (name) => readFileSync(path.join(process.cwd(), "src", name), "utf8");
const enc = src("modules/SHOS_Encounters_Prototype.jsx");
const contacts = src("modules/SHOS_Contacts_Prototype.jsx");
const testing = src("modules/SHOS_Testing_Prototype.jsx");

describe("11 Dec encounter fixes", () => {
  it("temporary location stores the string value, never the InputEvent", () => {
    expect(enc).toMatch(/id="encounter-temp-location"[^>]*onChange=\{\(e\) => set\("temporaryLocation"\)\(e\.target\.value\)\}/);
    expect(enc).not.toMatch(/value=\{form\.temporaryLocation[^}]*\} onChange=\{set\("temporaryLocation"\)\}/);
  });

  it("kink detail controls use a token that exists in both themes", () => {
    expect(enc).not.toMatch(/color: T\.contactsTeal/);
    expect(enc).not.toMatch(/background: T\.contactsTeal/);
    expect(enc).toMatch(/color: T\.encountersPink, cursor: "pointer", textDecoration: "underline"/);
  });

  it("the derived barrier chip is vertically centred like its siblings", () => {
    const i = enc.indexOf("chip.label");
    const chunk = enc.slice(i, i + 400);
    expect(chunk).toMatch(/display: "flex", alignItems: "center", justifyContent: "center"/);
  });

  it("contraceptive failure and aftercare live in the Activity tab", () => {
    const protection = enc.indexOf('encounters.protectionMedication"');
    // The read view earlier in the file also names this key; the FORM
    // occurrence is the one after the Protection card's section title.
    const fields = enc.indexOf('encounters.protectionFailure"', protection);
    const health = enc.indexOf('encounters.health"', fields);
    expect(protection).toBeGreaterThan(-1);
    expect(fields).toBeGreaterThan(protection);
    expect(fields).toBeLessThan(health);
  });
});

describe("11 Dec list fixes", () => {
  it("contacts has named toggles for name, encounter, record date and incomplete", () => {
    for (const mode of ["nameDesc", "firstEncounter", "oldest", "getMissingKeyContactFields"]) {
      expect(contacts).toContain(mode);
    }
    expect(contacts).toContain("Z–A");
    expect(contacts).toContain("First encounter");
    expect(contacts).toContain("Newest contact");
  });

  it("testing groups positives only in the display list", () => {
    expect(testing).toMatch(/groupPositiveTests\(sorted, resultNameById\)/);
    expect(testing).toMatch(/<PositiveGroupRow/);
  });
});
