// healthcareListConsistencyGuard.test.js — 29 Dec 2026 (owner priority "2&3>5>4").
// The five Healthcare lists shared the same bulk-toolbar and search patterns
// except for three drifted copies: raw "{selectedIds.length} selected" English
// with no live region in Clinic Visits / Symptom Log / Vaccinations, and
// placeholder-only search inputs with no aria-label in four of the five.
// This asserts both directions across the whole set so the drift cannot return.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (p) => fs.readFileSync(path.resolve(p), "utf8");

const MODULES = [
  "src/modules/SHOS_Testing_Prototype.jsx",
  "src/modules/SHOS_ClinicVisits_Prototype.jsx",
  "src/modules/SHOS_SymptomLog_Prototype.jsx",
  "src/modules/SHOS_Vaccinations_Prototype.jsx",
  "src/modules/SHOS_Measurements_Prototype.jsx",
];

describe("Healthcare list consistency", () => {
  it("every list announces its bulk selection count through one translated live region", () => {
    for (const file of MODULES) {
      const src = read(file);
      expect(src, `${file} lost its live selected-count`).toMatch(
        /role="status" aria-live="polite"[^>]*>\{tr\("common\.selectedCount", "\{count\} selected", \{ count: selectedIds\.length \}\)\}/
      );
      expect(src, `${file} still has a raw English selected count`).not.toMatch(/>\{selectedIds\.length\} selected</);
    }
    // Both English dictionaries carry the shared key.
    for (const dictFile of ["src/i18n/en.json", "src/i18n/en-US.json"]) {
      expect(JSON.parse(read(dictFile)).common.selectedCount, dictFile).toBe("{count} selected");
    }
  });

  it("every list search input has a translated aria-label backed by both dictionaries", () => {
    for (const file of MODULES) {
      const src = read(file);
      const key = src.match(/placeholder=\{tr\("([^"]+)", "([^"]+)"\)\} aria-label=\{tr\("\1", "\2"\)\}/);
      expect(key, `${file} search input is not translated + labelled`).toBeTruthy();
      for (const dictFile of ["src/i18n/en.json", "src/i18n/en-US.json"]) {
        const dict = JSON.parse(read(dictFile));
        expect(dict[key[1].split(".")[0]]?.[key[1].split(".")[1]], `${dictFile} missing ${key[1]}`).toBe(key[2]);
      }
    }
  });

  it("Select all still covers the full filtered set, not a rendered page", () => {
    for (const file of MODULES) {
      const src = read(file);
      // Symptom Log splits active + resolved rather than one `sorted` array,
      // but both cover its full filtered set.
      const fullSet = /setSelectedIds\(selectedIds\.length === sorted\.length \? \[\] : sorted\.map\(/
        .test(src)
        || /const visible = \[\.\.\.active, \.\.\.resolved\]\.map\(\(e\) => e\.id\); setSelectedIds\(/.test(src)
        || /setSelectedIds\(selectedIds\.length === allVisibleIds\.length \? \[\] : allVisibleIds\)/.test(src);
      expect(fullSet, `${file} Select all lost full-set coverage`).toBe(true);
    }
  });

  it("FHIR import integrity fixes remain pinned (already shipped in e6dd1e3)", () => {
    const fhir = read("src/calculations/fhirImport.js");
    expect(fhir).toMatch(/periodUnit === "wk" \|\| periodUnit === "mo"/);
    expect(fhir).toMatch(/hasCountUnit = \/\^\(tablet\|tab\|capsule\|cap\|dose\|unit\|count\|pill\)s\?\$\//);
    expect(fhir).toMatch(/MedicationRepository\.create\(row, \{ archived: true \}\)/);
    expect(read("src/modules/settings/FhirImportSheet.jsx")).toMatch(/useOverlayBackHandler\(/);
  });
});
