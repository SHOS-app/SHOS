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
const settings = read("src/modules/SHOS_Settings_Prototype.jsx");
const locations = read("src/modules/settings/LocationsScreen.jsx");
const manageLists = read("src/modules/settings/ManageListsScreen.jsx");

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

  it("opens Locations itself, not the Settings root", () => {
    expect(settings).toContain('useState(initialScreen === "locations")');
    expect(app).toContain("initialScreen={settingsInitialScreen}");
  });

  // Slice the exact JSX tag instead of a regex with [^>]*: arrow functions
  // inside props contain '>', which would stop the match mid-tag and make the
  // assertion silently check nothing.
  const tagSlice = (src, tag) => {
    const start = src.indexOf(`<${tag}`);
    expect(start).toBeGreaterThan(-1);
    return src.slice(start, src.indexOf("/>", start) + 2);
  };

  it("shows linked records and opens their real records", () => {
    const tag = tagSlice(settings, "LocationsScreen");
    expect(tag).toContain("onNavigateToRecord={onNavigateToRecord}");
    expect(locations).toContain("linkedByLocation");
    expect(locations).toContain("onNavigateToRecord?.(item.tab, item.id, item.subTab)");
    expect(locations).toContain('t("locations.linkedRecords"');
  });

  it("offers a direct edit route into the Locations registry that returns to Locations", () => {
    expect(settings).toContain('setManageListsInitialRegistry("locations")');
    expect(tagSlice(settings, "ManageListsScreen")).toContain("initialRegistry={manageListsInitialRegistry}");
    expect(manageLists).toContain("initialRegistry ? REGISTRIES.find");
    expect(locations).toContain("onOpenManageLists");
    expect(tagSlice(settings, "LocationsScreen")).toContain("onOpenManageLists={() => { setManageListsInitialRegistry");
    // ManageLists must render after Locations to stack above it on Back/Close.
    expect(settings.indexOf("<LocationsScreen")).toBeLessThan(settings.indexOf("<ManageListsScreen"));
  });

  it("excludes archived locations from the directory", () => {
    expect(locations).toContain("all.filter((l) => !l.isArchived)");
  });

  it("both locales have the new strings", () => {
    for (const locale of ["en", "en-US"]) {
      const json = JSON.parse(read(`src/i18n/${locale}.json`));
      expect(json.home.locations).toBe("Locations");
      expect(json.encounters.newLocationSave).toBe("Save location");
      expect(json.locations.edit).toBe("Edit locations");
      expect(json.locations.linkedRecords).toBe("Used in {count} records");
    }
  });
});
