// 28 Dec 2026 — Manage Lists usage/reassociation coverage guard.
// Before this fix, three editable lists had no SOURCES mapping: the editor
// said "0 records use this" and reassociate permanently deleted the archived
// value after moving 0 records. Guard the mapping BOTH ways (no unmapped list,
// no dead mapping) and the zero-move deletion guard.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (f) => fs.readFileSync(path.resolve("src", f), "utf8");

describe("every editable option list has honest usage and safe reassociation", () => {
  it("every SEED_LISTS key has a SOURCES mapping, a friendly label and a known icon", async () => {
    const { CustomOptionListsRepository, OPTION_LIST_LABELS, OPTION_LIST_ICONS } = await import("../repositories/customOptionListsRepository.js");
    const { SOURCES } = await import("./optionListUsage.js");
    // Read the icon component map as source rather than importing the JSX
    // module (pulling React + all repositories into a pure guard costs ~25s).
    const iconComponents = read("modules/SHOS_OptionListEditor_Prototype.jsx");
    const names = CustomOptionListsRepository.getAllListNames();
    expect(names.length).toBeGreaterThan(15);
    const missingSources = names.filter((n) => !SOURCES[n]);
    const missingLabels = names.filter((n) => !OPTION_LIST_LABELS[n]);
    const missingIcons = names.filter((n) => !OPTION_LIST_ICONS[n] || !new RegExp(`\\b${OPTION_LIST_ICONS[n].icon}\\b`).test(iconComponents.split("ICON_COMPONENTS =")[1] || ""));
    expect(missingSources, `lists with no usage mapping: ${missingSources.join(", ")}`).toEqual([]);
    expect(missingLabels, `lists with raw-key labels: ${missingLabels.join(", ")}`).toEqual([]);
    expect(missingIcons, `lists with no valid icon: ${missingIcons.join(", ")}`).toEqual([]);
    // No stale SOURCES entries for lists that no longer exist.
    const dead = Object.keys(SOURCES).filter((n) => !names.includes(n));
    expect(dead, `stale SOURCES entries: ${dead.join(", ")}`).toEqual([]);
    // Dynamic ESM imports of 10+ repositories plus a JSX module can exceed
    // Vitest's 5s default under full-suite load; bounded, not a blanket waiver.
  }, 30_000);

  it("reassociate never deletes an archived value when 0 records moved", () => {
    const editor = read("modules/SHOS_OptionListEditor_Prototype.jsx");
    expect(editor).toMatch(/const count = await reassociateOptionValue\(listName, oldValue, newValue\);[\s\S]{0,180}if \(count === 0\)/);
    expect(editor).toMatch(/kept archived rather than deleted/);
  });

  it("the three previously unmapped lists read their real repository fields", () => {
    const usage = read("calculations/optionListUsage.js");
    expect(usage).toMatch(/ethnicity: \[[\s\S]{0,220}ContactRepository[\s\S]{0,220}MyProfileRepository/);
    expect(usage).toMatch(/build: \[[\s\S]{0,220}ContactRepository[\s\S]{0,220}MyProfileRepository/);
    expect(usage).toMatch(/locationType: \[[\s\S]{0,220}LocationsRepository[\s\S]{0,220}MeasurementRepository/);
  });
});
