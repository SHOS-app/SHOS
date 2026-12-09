import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseOffsetInput, formatOffsetInput } from "./timezoneOverride.js";

describe("timezone offset input", () => {
  it("uses JS's minutes-behind-UTC convention", () => {
    expect(parseOffsetInput("+02:00")).toBe(-120);
    expect(parseOffsetInput("-05:00")).toBe(300);
    expect(parseOffsetInput("+05:30")).toBe(-330);
    expect(parseOffsetInput("+00:00")).toBe(0);
  });

  it("round-trips the display form", () => {
    for (const text of ["+02:00", "-05:00", "+05:30", "+00:00"]) {
      expect(formatOffsetInput(parseOffsetInput(text))).toBe(text);
    }
  });

  it("refuses impossible or malformed values", () => {
    for (const bad of ["", "2:00", "+15:00", "+02:60", "+14:30", "GMT+2", null]) {
      expect(parseOffsetInput(bad)).toBeNull();
    }
  });

  it("an absent offset formats as blank, meaning AUTO", () => {
    expect(formatOffsetInput(null)).toBe("");
    expect(formatOffsetInput(undefined)).toBe("");
  });
});

describe("per-record override wiring", () => {
  const read = (p) => readFileSync(join(process.cwd(), p), "utf8");

  it("dose-log editor and encounter form both expose the override", () => {
    const meds = read("src/modules/SHOS_Medication_Dashboard_Prototype.jsx");
    const encounters = read("src/modules/SHOS_Encounters_Prototype.jsx");
    for (const [name, src] of [["dose log", meds], ["encounter", encounters]]) {
      expect(src, `${name} renders the field`).toContain("<TimezoneOverrideField");
      expect(src, `${name} persists the offset`).toContain("tzOffsetMinutes");
    }
  });
});
