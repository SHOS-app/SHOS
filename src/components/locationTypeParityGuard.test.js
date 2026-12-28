// locationTypeParityGuard.test.js — 28 Dec 2026
//
// Owner report: duplicate location type options ("His Car" with and without
// an emoji) and no quick way to filter by untyped locations.
import fs from "fs";
import path from "path";
import { describe, it, expect } from "vitest";

const read = (p) => fs.readFileSync(path.resolve(process.cwd(), p), "utf8");

describe("location type canonicalisation and untyped filter", () => {
  it("LocationEditor offers one canonical list, not LOCATION_TYPE_OPTIONS + editable options", () => {
    const editor = read("src/modules/settings/LocationEditor.jsx");
    expect(editor).toMatch(/canonicalLocationType/);
    expect(editor).not.toMatch(/\.\.\.LOCATION_TYPE_OPTIONS/);
  });
  it("LocationsScreen exposes an Untyped filter chip", () => {
    const screen = read("src/modules/settings/LocationsScreen.jsx");
    expect(screen).toMatch(/__untyped__/);
    expect(screen).toMatch(/Untyped/);
  });
  it("Clinic Visits recognises both legacy and canonical Clinic types", () => {
    const src = read("src/modules/SHOS_ClinicVisits_Prototype.jsx");
    expect(src).toMatch(/canonicalLocationType\(a\.type\) === clinicType/);
  });
});
