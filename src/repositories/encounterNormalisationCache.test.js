// 28 Dec 2026 — the normalised getAll() cache is keyed by the encounters array
// reference. Guard the two ways a reference-keyed cache can go wrong: stale
// reads after a mutation/rollback, and caller mutation leaking into the cache.
import { describe, it, expect, vi, beforeEach } from "vitest";

const store = new Map();
let failNextSave = false;
vi.mock("../storage/storageAdapter.js", () => ({
  localStorageAdapter: {
    load: vi.fn(async (key, fallback) => (store.has(key) ? structuredClone(store.get(key)) : fallback)),
    save: vi.fn(async (key, value) => {
      if (failNextSave) { failNextSave = false; return false; }
      store.set(key, structuredClone(value));
      return true;
    }),
    getLastGoodValue: vi.fn((key) => (store.has(key) ? structuredClone(store.get(key)) : undefined)),
  },
}));

const { EncounterRepository } = await import("./encounterRepository.js");

describe("encounter normalised snapshot cache", () => {
  beforeEach(() => {
    store.clear();
    store.set("shos_encounters", []);
    failNextSave = false;
    EncounterRepository.__testOnlyReset();
  });

  it("returns isolated copies so callers cannot corrupt the cached snapshot", async () => {
    await EncounterRepository.create({ title: "First", attendeeIds: [], kinksInvolved: [] });
    const a = await EncounterRepository.getAll();
    a[0].title = "MUTATED BY CALLER";
    a[0].kinksInvolved.push({ kinkId: "junk" });
    a.sort(() => -1);
    const b = await EncounterRepository.getAll();
    expect(b).toHaveLength(1);
    expect(b[0].title).toBe("First");
    expect(b[0].kinksInvolved).toEqual([]);
  });

  it("invalidates on mutations without a manual invalidation list", async () => {
    const created = await EncounterRepository.create({ title: "Before", attendeeIds: [], kinksInvolved: [] });
    expect((await EncounterRepository.getAll())[0].title).toBe("Before");
    await EncounterRepository.update(created.id, { title: "After" });
    const rows = await EncounterRepository.getAll();
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe("After");
  });

  it("recomputes normalisation from raw rolled-back data on a failed save", async () => {
    await EncounterRepository.create({ title: "Saved", attendeeIds: [], kinksInvolved: [] });
    failNextSave = true;
    const phantom = await EncounterRepository.create({ title: "NOT SAVED", attendeeIds: [], kinksInvolved: [] });
    const rows = await EncounterRepository.getAll();
    expect(rows).toHaveLength(1);
    expect(rows[0].id).not.toBe(phantom.id);
    expect(rows[0].title).toBe("Saved");
    expect(rows[0].kinksInvolved).toEqual([]);
    expect(rows[0].activityDetails).toEqual([]);
  });
});
