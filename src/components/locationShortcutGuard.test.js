// locationShortcutGuard.test.js — 14 Dec 2026.
// New-location creation from the encounter form and the Home shortcut to
// Settings → Locations. Source-level because they are wiring, not maths.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");
const enc = read("src/modules/SHOS_Encounters_Prototype.jsx");
const home = read("src/modules/SHOS_Home_Prototype.jsx");
const app = read("src/App.jsx");

describe("location creation from an encounter", () => {
  it("creates a real location and selects it on the form", () => {
    expect(enc).toMatch(/LocationsRepository\.create\(\{/);
    expect(enc).toContain("relatedContactId: newLocationContactId");
    expect(enc).toContain('set("locationId")(created.id)');
  });

  it("does not create a location for an empty name", () => {
    expect(enc).toContain("newLocationNameRequired");
  });
});

describe("Home shortcut to Locations", () => {
  it("wires the button through App to Settings", () => {
    expect(home).toContain("onOpenLocations");
    expect(home).toContain('tr("home.locations", "Locations")');
    expect(app).toContain("openSettingsToLocations");
    expect(app).toContain('setSettingsInitialScreen("locations")');
    expect(app).toContain("onOpenLocations={openSettingsToLocations}");
  });

  it("both locales have the new strings", () => {
    for (const locale of ["en", "en-US"]) {
      const json = JSON.parse(read(`src/i18n/${locale}.json`));
      expect(json.home.locations).toBe("Locations");
      expect(json.encounters.newLocationSave).toBe("Save location");
    }
  });
});
