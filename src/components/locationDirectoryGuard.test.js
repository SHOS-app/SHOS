// 19 Nov — read-only Locations directory in Settings + custom location types.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), "utf8");
const SCREEN = read("src/modules/settings/LocationsScreen.jsx");
const SETTINGS = read("src/modules/SHOS_Settings_Prototype.jsx");
const OPTIONS = read("src/repositories/customOptionListsRepository.js");
const MANAGE = read("src/modules/settings/ManageListsScreen.jsx");
// 27 Dec: custom type editing moved from ManageListsScreen into the one
// LocationEditor so there is a single explicit-Save editor.
const EDITOR = read("src/modules/settings/LocationEditor.jsx");
const HELPER = read("src/calculations/locationDirectory.js");

describe("Locations directory", () => {
  it("is a discoverable Settings entry in Content & Lists", () => {
    expect(SETTINGS).toMatch(/import\("\.\/settings\/LocationsScreen"\)/);
    expect(SETTINGS).toMatch(/<SettingsRow icon=\{MapPin\} label="Locations"/);
    expect(SETTINGS).toMatch(/screen: "locations"/);
    expect(SETTINGS).toMatch(/screen === "locations"/);
    expect(SETTINGS).toMatch(/<LocationsScreen onClose/);
  });

  it("lists named locations grouped by type with copy + Maps actions", () => {
    expect(SCREEN).toMatch(/groupLocationsByType\(locations\)/);
    expect(SCREEN).toMatch(/clipboard\.writeText\(formatAddress\(location\)\)/);
    expect(SCREEN).toMatch(/buildMapsSearchUrl\(location\)/);
    expect(SCREEN).toMatch(/target="_blank" rel="noopener noreferrer"/);
  });

  it("flags missing addresses for used locations but not cars", () => {
    expect(HELPER).toMatch(/needsAddressNudge/);
    expect(SCREEN).toMatch(/needsAddressNudge\(location, \{ usedByCount \}/);
  });

  it("owns one Maps URL constant, not an invented per-row URL", () => {
    expect(HELPER).toMatch(/MAPS_SEARCH_BASE = "https:\/\/www\.google\.com\/maps\/search\/\?api=1&query="/);
    const urls = HELPER.match(/https?:\/\/[^"'\s]+/g) || [];
    expect(urls.every((u) => u.startsWith("https://www.google.com/maps/search/"))).toBe(true);
  });

  it("uses role=status for the copy feedback (a11y)", () => {
    expect(SCREEN).toMatch(/role="status"/);
  });
});

describe("custom location types", () => {
  it("has an editable locationType list in the one LocationEditor", () => {
    expect(OPTIONS).toMatch(/locationType: \[/);
    expect(EDITOR).toMatch(/getRanked\("locationType"\)/);
    expect(EDITOR).toMatch(/t\("locations\.newType"/);
    expect(EDITOR).toMatch(/CustomOptionListsRepository\.add\("locationType"/);
    expect(MANAGE).toMatch(/r\.key === "locations" && onOpenLocations/);
  });

  it("keeps legacy emoji-tagged values visible even when not in the new list", () => {
    // 28 Dec: legacy emoji-tagged types are canonicalised to their plain name
    // rather than kept as a second picker entry, and the select's value uses
    // that canonical form so an existing record still shows its type.
    expect(EDITOR).toMatch(/const currentType = canonicalLocationType\(form\.type\)/);
    expect(EDITOR).toMatch(/\.\.\.\(currentType \? \[currentType\] : \[\]\)/);
    expect(EDITOR).toMatch(/<select value=\{currentType\}/);
  });

  it("loads typeOptions with the tuple hook (a setter is needed on add)", () => {
    // Regression: useLoadedMemo returns ONLY a value, so destructuring
    // [typeOptions, setTypeOptions] left both undefined -> "typeOptions is not
    // iterable" and a broken add. The setter needs useLoadedState.
    expect(EDITOR).toMatch(/const \[typeOptions, setTypeOptions\] = useLoadedState\(/);
    expect(EDITOR).not.toMatch(/const \[typeOptions, setTypeOptions\] = useLoadedMemo\(/);
  });
});
