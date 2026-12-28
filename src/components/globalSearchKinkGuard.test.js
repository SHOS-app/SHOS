// globalSearchKinkGuard.test.js — 26 Dec 2026 owner feedback:
// "Search by kinks / find who / when / encounters linked."
// The index is built against REAL seed repositories and the REAL KinkRegistry,
// so a fixture cannot hand-write a kink shape that hides a wiring defect.
import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const mockStore = new Map();
vi.mock("../storage/storageAdapter", () => ({
  localStorageAdapter: {
    load: vi.fn((key, fallback) => (mockStore.has(key) ? mockStore.get(key) : fallback)),
    save: vi.fn((key, value) => { mockStore.set(key, value); return true; }),
  },
}));
vi.mock("../storage/storageAdapter.js", () => ({
  localStorageAdapter: {
    load: vi.fn((key, fallback) => (mockStore.has(key) ? mockStore.get(key) : fallback)),
    save: vi.fn((key, value) => { mockStore.set(key, value); return true; }),
  },
}));

import { buildIndex, capResultsPerType } from "../modules/SHOS_GlobalSearch_Prototype.jsx";
import { EncounterRepository } from "../repositories/encounterRepository.js";

beforeEach(() => { mockStore.clear(); });

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");
const SEARCH = read("src/modules/SHOS_GlobalSearch_Prototype.jsx");

describe("kink-enriched global search index", () => {
  it("attaches real kink pairs to contacts and encounters, with who and when on encounters", async () => {
    const index = await buildIndex(false);
    const contacts = index.filter((r) => r.type === "contact");
    const encounters = index.filter((r) => r.type === "encounter");
    expect(contacts.length).toBeGreaterThan(0);
    expect(encounters.length).toBeGreaterThan(0);

    const withFistingContact = contacts.find((r) => r.kinkPairs?.some((k) => k.name === "Fisting"));
    const withFistingEncounter = encounters.find((r) => r.kinkPairs?.some((k) => k.name === "Fisting"));
    expect(withFistingContact).toBeTruthy();
    expect(withFistingEncounter).toBeTruthy();
    expect(withFistingContact.kinkPairs).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "kink_016", name: "Fisting" }),
    ]));
    expect(withFistingEncounter.detail).toBeTruthy();
    expect(withFistingEncounter.subtitle).toBeTruthy();
  });

  it("masks contact names and encounter attendees under Anonymise mode", async () => {
    const full = await buildIndex(false);
    const masked = await buildIndex(true);
    const fullContact = full.find((r) => r.type === "contact" && r.kinkPairs?.length);
    const maskedContact = masked.find((r) => r.id === fullContact.id);
    const fullEnc = full.find((r) => r.type === "encounter" && r.kinkPairs?.length && r.detail);
    const maskedEnc = masked.find((r) => r.id === fullEnc.id);
    expect(maskedContact.title).not.toBe(fullContact.title);
    expect(maskedEnc.detail).toBe("");
    // Kink names stay searchable exactly as they were before this change.
    expect(maskedEnc.kinkPairs).toEqual(fullEnc.kinkPairs);
  });
});

describe("second-pass extrapolation fixes", () => {
  it("caps per type so undated Contacts survive a popular kink with many encounters", () => {
    const rows = [
      ...Array.from({ length: 40 }, (_, i) => ({ type: "encounter", id: `e${i}`, date: `2026-10-${String((i % 28) + 1).padStart(2, "0")}` })),
      ...Array.from({ length: 5 }, (_, i) => ({ type: "contact", id: `c${i}`, date: null })),
    ];
    const capped = capResultsPerType(rows);
    expect(capped.filter((r) => r.type === "encounter")).toHaveLength(30);
    // The old global .slice(0, 30) dropped all five of these.
    expect(capped.filter((r) => r.type === "contact")).toHaveLength(5);
    expect(read("src/calculations/globalSearchFilters.js")).toContain("return capResultsPerType(sorted)");
  });

  it("indexes kinks carried only in an encounter's activityDetails", async () => {
    await EncounterRepository.replaceAll([{
      id: "enc_activity_only",
      title: "Activity breakdown encounter",
      date: "2026-10-02T20:00:00.000Z",
      kinksInvolved: [],
      activityDetails: [{ kinkId: "kink_016", count: 2 }],
      attendeeIds: [],
      isArchived: false,
    }]);
    const index = await buildIndex(false);
    const enc = index.find((r) => r.type === "encounter" && r.id === "enc_activity_only");
    expect(enc).toBeTruthy();
    expect(enc.kinkPairs).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "kink_016", name: "Fisting" }),
    ]));
  });
});

describe("screen wiring for kink-first search", () => {
  it("keeps kink filtering inside the shopping-style Filter & Sort menu", () => {
    expect(SEARCH).toContain("const [showFilterMenu, setShowFilterMenu] = useState(false)");
    expect(SEARCH).toContain('aria-label="Filter and sort"');
    expect(SEARCH).toContain('<FilterSection title="Kinks">');
    expect(SEARCH).toContain('toggleIn("kinkIds", k.id)');
    expect(SEARCH).toContain("applyGlobalSearchFilters");
  });

  it("hides the passive kink, person and age filter vocabularies under Anonymise mode", () => {
    expect(SEARCH).toMatch(/\{!anonymise && \(\s*<>[\s\S]*?<FilterSection title="Kinks">[\s\S]*?<FilterSection title="People">[\s\S]*?<FilterSection title="Age">/);
  });

  it("shows the matched kink, who and when on each result row", () => {
    expect(SEARCH).toContain("fuzzyIncludes(k.name, q)");
    expect(SEARCH).toContain("if (result.detail) parts.push(result.detail)");
    expect(SEARCH).toContain("activeKinkName={activeKinkName}");
  });
});
