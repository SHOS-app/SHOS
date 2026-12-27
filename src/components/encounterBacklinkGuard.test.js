// encounterBacklinkGuard.test.js — 27 Dec 2026 reciprocal links.
// LocationsScreen already chips linked encounters/visits; the Encounter detail
// now chips its saved location back to the Locations directory (attendees
// already linked to contact cards).
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");

describe("reciprocal encounter → location backlink", () => {
  it("App passes openSettingsToLocations to every active module", () => {
    const app = read("src/App.jsx");
    expect(app).toContain("onOpenLocations={openSettingsToLocations}");
  });

  it("Encounters detail taps through to Locations for saved locations", () => {
    const enc = read("src/modules/SHOS_Encounters_Prototype.jsx");
    // The prop must reach ActivityDetails, not just the module signature.
    expect(enc).toContain("function ActivityDetails({ T, encounterId, onBack, onEdit, onNavigateToRecord, onOpenLocations");
    expect(enc).toContain("<ActivityDetails T={T} encounterId={screen.id}");
    expect(enc).toContain("onNavigateToRecord={onNavigateToRecord} onOpenLocations={onOpenLocations}");
    expect(enc).toContain("Open linked location:");
    expect(enc).toContain('onNavigateToRecord?.("contacts", id)');
  });
});
