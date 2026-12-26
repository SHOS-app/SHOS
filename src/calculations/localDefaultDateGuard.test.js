// localDefaultDateGuard.test.js — 26 Dec 2026 final sweep.
// Four default-form dates built a local day key from real UTC:
// `new Date().toISOString().slice(0, 10)`. Between 23:00 and midnight in BST
// (UTC+1), that is TOMORROW's date, so a newly opened Vaccination, Symptom
// Log or Measurement form defaulted to the wrong day. All three modules
// already import nowAsDateString() (local getters), so this is a wiring fix.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), "src/modules", p), "utf8");

describe("default form dates use the local day, not UTC", () => {
  for (const file of ["SHOS_Vaccinations_Prototype.jsx", "SHOS_SymptomLog_Prototype.jsx", "SHOS_Measurements_Prototype.jsx"]) {
    it(`${file} uses nowAsDateString() and never a UTC-sliced day`, () => {
      const src = read(file);
      expect(src).toContain("nowAsDateString");
      expect(src).not.toMatch(/new Date\(\)\.toISOString\(\)\.slice\(0, 10\)/);
    });
  }
});
