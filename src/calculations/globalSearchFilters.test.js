import { describe, it, expect } from "vitest";
import {
  applyGlobalSearchFilters, buildFilterOptions, activeFilterCount, patchDateFilter,
  DEFAULT_SEARCH_FILTERS,
} from "./globalSearchFilters";

const NOW = Date.parse("2026-12-28T12:00:00Z");
const fuzzy = (hay, needle) => String(hay || "").toLowerCase().includes(String(needle || "").toLowerCase());
const INDEX = [
  { type: "contact", id: "c1", title: "Alex", searchText: "Alex Fisting", date: "2026-12-01T10:00:00.000Z",
    age: 28, personIds: ["c1"], personNames: ["Alex"], kinkPairs: [{ id: "k1", name: "Fisting" }] },
  { type: "contact", id: "c2", title: "Sam", searchText: "Sam", date: "2026-06-01T10:00:00.000Z",
    age: 52, personIds: ["c2"], personNames: ["Sam"], kinkPairs: [] },
  { type: "encounter", id: "e1", title: "Evening", searchText: "Alex Fisting", date: "2026-12-24T10:00:00.000Z",
    personIds: ["c1"], personNames: ["Alex"], kinkPairs: [{ id: "k1", name: "Fisting" }] },
  { type: "encounter", id: "e2", title: "Older", searchText: "Sam", date: "2026-01-05T10:00:00.000Z",
    personIds: ["c2"], personNames: ["Sam"], kinkPairs: [] },
  { type: "medication", id: "m1", title: "PrEP", searchText: "PrEP", date: null, personIds: [], kinkPairs: [] },
];

const run = (patch) => applyGlobalSearchFilters(INDEX, { ...DEFAULT_SEARCH_FILTERS, ...patch }, { fuzzyIncludes: fuzzy, nowMs: NOW });

describe("shopping-style Global Search filters", () => {
  it("returns nothing with no query and no filters", () => {
    expect(run({})).toEqual([]);
    expect(activeFilterCount(DEFAULT_SEARCH_FILTERS)).toBe(0);
  });

  it("sorts chronological, alphabetical and oldest first honestly", () => {
    expect(run({ query: "a", sortMode: "chronological" }).map((r) => r.id)).toEqual(["e1", "c1", "c2", "e2"]);
    expect(run({ query: "a", sortMode: "oldest" }).map((r) => r.id)).toEqual(["e2", "c2", "c1", "e1"]);
    expect(run({ query: "a", sortMode: "alphabetical" })[0].id).toBe("c1");
  });

  it("filters by kink, person, record type and age band", () => {
    expect(run({ kinkIds: ["k1"] }).map((r) => r.id)).toEqual(["e1", "c1"]);
    expect(run({ personIds: ["c2"] }).map((r) => r.id)).toEqual(["c2", "e2"]);
    expect(run({ types: ["encounter"] }).map((r) => r.id)).toEqual(["e1", "e2"]);
    expect(run({ ageBand: "25to34" }).map((r) => r.id)).toEqual(["c1"]);
    expect(run({ ageBand: "45plus" }).map((r) => r.id)).toEqual(["c2"]);
  });

  it("filters by date preset and custom from/to, excluding undated rows", () => {
    expect(run({ datePreset: "30d" }).map((r) => r.id)).toEqual(["e1", "c1"]);
    expect(run({ datePreset: "7d" }).map((r) => r.id)).toEqual(["e1"]);
    expect(run({ dateFrom: "2026-06-01", dateTo: "2026-12-02" }).map((r) => r.id)).toEqual(["c1", "c2"]);
    expect(activeFilterCount({ ...DEFAULT_SEARCH_FILTERS, kinkIds: ["k1"], types: ["contact"] })).toBe(2);
  });

  it("treats presets and From/To as one mutually exclusive Date filter", () => {
    const preset = patchDateFilter(DEFAULT_SEARCH_FILTERS, { datePreset: "7d" });
    expect(activeFilterCount(preset)).toBe(1);
    // Typing a custom bound clears the preset so no hidden cutoff survives.
    const custom = patchDateFilter(preset, { dateFrom: "2026-06-01" });
    expect(custom.datePreset).toBe("any");
    expect(activeFilterCount(custom)).toBe(1);
    expect(applyGlobalSearchFilters(INDEX, custom, { fuzzyIncludes: fuzzy, nowMs: NOW }).map((r) => r.id))
      .toEqual(["e1", "c1", "c2"]); // e1 Dec 24 survives — no hidden 7-day cutoff
    // Choosing a preset clears both custom bounds.
    expect(patchDateFilter(custom, { datePreset: "30d" })).toEqual({ ...DEFAULT_SEARCH_FILTERS, datePreset: "30d" });
  });

  it("builds menu options from real index content", () => {
    const opts = buildFilterOptions(INDEX);
    expect(opts.kinks).toEqual([{ id: "k1", name: "Fisting" }]);
    expect(opts.persons.map((p) => p.name)).toEqual(["Alex", "Sam"]);
    expect(opts.types.map((t) => t.id)).toContain("contact");
  });
});
