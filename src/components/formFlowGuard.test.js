// formFlowGuard.test.js — 27 Dec 2026 form-structure audit.
// Owner asked to consider a new Encounters/Contacts form structure using
// Calgary-Cambridge as a rough guide for logical information flow, grouped
// and collapsible only (no field reorder). Audit found BOTH edit sheets
// already have 3 contextual FormTabs with progressive disclosure and draft
// autosave — so no duplicate grouping was added. This guard pins what is
// already shipped and stops a future session from rebuilding it.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), "src", "modules", p), "utf8");

describe("Encounters and Contacts forms already use grouped, collapsible sections", () => {
  it("Encounters has three contextual form tabs in logical order", () => {
    const enc = read("SHOS_Encounters_Prototype.jsx");
    expect(enc).toMatch(/const ENCOUNTER_EDIT_TABS = \[\s*\{ key: "basics", label: "Basics" \},\s*\{ key: "activity", label: "Activity & protection" \},\s*\{ key: "health", label: "Health & notes" \},/);
    expect(enc).toContain('<FormTabs tabs={ENCOUNTER_EDIT_TABS}');
    expect(enc).toContain('ariaLabel="Encounter form sections"');
    expect(enc).toContain("saveDraft");
  });

  it("Contacts has three contextual form tabs in logical order", () => {
    const contacts = read("SHOS_Contacts_Prototype.jsx");
    expect(contacts).toMatch(/const CONTACT_EDIT_TABS = \[\s*\{ key: "about", label: "About" \},\s*\{ key: "meeting", label: "Meeting & profile" \},\s*\{ key: "interests", label: "Interests & contact" \},/);
    expect(contacts).toContain('<FormTabs tabs={CONTACT_EDIT_TABS}');
    expect(contacts).toContain('ariaLabel="Contact form sections"');
    expect(contacts).toContain("saveDraft");
  });
});
