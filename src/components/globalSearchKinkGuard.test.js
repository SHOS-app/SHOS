// globalSearchKinkGuard.test.js — 26 Dec 2026 owner feedback:
// "Search by kinks / find who / when / encounters linked."
// The index is built against REAL seed repositories and the REAL KinkRegistry,
// so a fixture cannot hand-write a kink shape that hides a wiring defect.
import { describe, it, expect, vi } from "vitest";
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

import { buildIndex } from "../modules/SHOS_GlobalSearch_Prototype.jsx";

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

describe("screen wiring for kink-first search", () => {
  it("offers kink chips and filters results by selected kink", () => {
    expect(SEARCH).toContain("const [kinkFilter, setKinkFilter] = useState(null)");
    expect(SEARCH).toContain("const kinkChips = useMemo(");
    expect(SEARCH).toContain("(!kinkFilter || (r.kinkPairs || []).some((k) => k.id === kinkFilter))");
    expect(SEARCH).toContain("setKinkFilter(active ? null : k.id)");
  });

  it("shows the matched kink, who and when on each result row", () => {
    expect(SEARCH).toContain("fuzzyIncludes(k.name, q)");
    expect(SEARCH).toContain("if (result.detail) parts.push(result.detail)");
    expect(SEARCH).toContain("activeKinkName={activeKinkName}");
  });
});
