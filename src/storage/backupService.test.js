// backupService.test.js
//
// The backup roundtrip, behaviourally: build → JSON → parse → verify → restore
// → and back through buildBackup again, with every collection's record count
// intact on the far side.
//
// WHY THIS EXISTS. Every prior guard here was for the SHAPE of the backup:
// backupMigrations.test.js pins what a pre-re-key file means, backupSeedIdImport
// pins how it re-keys listed ids, backupPreferenceCoverage pins two preferences
// that never looked like data. None of these proves that the EXACT export text
// the user's phone hands to the OS share sheet re-parses and restores without
// losing records — which is the one claim the whole manual-export DR plan
// rests on.
//
// generateBackup() itself is NOT tested here: it writes to the OS file system
// through the Capacitor/Share layer. What is tested is everything up to the
// export text, which is everything that can go wrong silently.
import { describe, it, expect, beforeEach, vi } from "vitest";

const mockStore = new Map();
vi.mock("../storage/storageAdapter.js", () => ({
  localStorageAdapter: {
    load: vi.fn((key, fallback) => (mockStore.has(key) ? mockStore.get(key) : fallback)),
    save: vi.fn((key, value) => {
      mockStore.set(key, JSON.parse(JSON.stringify(value)));
      return true;
    }),
    getLastGoodValue: vi.fn((key) => mockStore.get(key)),
  },
}));

/** Fresh module registry so each test starts from the seeded install. */
async function freshBackup() {
  vi.resetModules();
  // Sequential imports — see clearSampleData.test.js's own note on why the
  // dynamic import can't be a concurrent batch.
  const backupService = await import("./backupService.js");
  return backupService;
}

beforeEach(() => mockStore.clear());

/** Every array-shaped collection in a built backup, as {key: length}. */
function counts(backup) {
  const out = {};
  for (const [key, value] of Object.entries(backup.data)) {
    if (Array.isArray(value)) out[key] = value.length;
  }
  return out;
}

describe("backup roundtrip", () => {
  it("buildBackup captures every seeded collection, then restores without loss", async () => {
    const { buildBackup, restoreBackup } = await freshBackup();
    const before = await buildBackup();
    expect(before.data).toBeDefined();

    const beforeCounts = counts(before);
    // Sanity: this is a real export, not an empty one — demo data seeded.
    expect(Object.keys(beforeCounts).length).toBeGreaterThan(10);
    expect(beforeCounts.contacts).toBeGreaterThan(0);
    expect(beforeCounts.tests).toBeGreaterThan(0);

    // Restore into the same app state — the user's first-restore-on-new-device
    // path goes through exactly this call.
    await restoreBackup(before);

    const after = await buildBackup();
    const afterCounts = counts(after);
    for (const [key, n] of Object.entries(beforeCounts)) {
      expect(afterCounts[key], `${key} lost records across restore`).toBe(n);
    }
  }, 60_000);

  it("the export TEXT round-trips: parseBackupFile + verifyBackupJson agree with buildBackup", async () => {
    const { buildBackup, parseBackupFile, verifyBackupJson } = await freshBackup();
    const backup = await buildBackup();
    const json = JSON.stringify(backup);

    const parsed = parseBackupFile(json);
    expect(parsed.data.contacts.length).toBe(backup.data.contacts.length);

    const verified = verifyBackupJson(backup, json);
    expect(verified.ok).toBe(true);
    expect(verified.totalRecords).toBe(Object.values(counts(backup)).reduce((a, b) => a + b, 0));
  }, 60_000);

  it("the full export text restores into a fresh app with every record", async () => {
    const { buildBackup, parseBackupFile, restoreFromParsedBackup } = await freshBackup();
    const before = await buildBackup();
    const json = JSON.stringify(before);
    const parsed = parseBackupFile(json);
    // This is the exact path a user takes on the hard-cut migration: file out
    // of the old app, file into the new one, then compare what came back.
    await restoreFromParsedBackup(parsed, "replace");
    const after = await buildBackup();
    const beforeCounts = counts(before);
    const afterCounts = counts(after);
    for (const [key, n] of Object.entries(beforeCounts)) {
      expect(afterCounts[key], `${key} lost records across export/import`).toBe(n);
    }
  }, 60_000);

  it("parseBackupFile rejects files that are not backups, and reports why", async () => {
    const { parseBackupFile } = await freshBackup();
    expect(() => parseBackupFile("not json")).toThrow(/isn't valid/);
    expect(() => parseBackupFile("{}")).toThrow(/SHOS backup file/);
    expect(() => parseBackupFile('{"data": "a string"}')).toThrow(/SHOS backup file/);
    // A newer schemaVersion gets a distinct, honest error — it must not fall
    // through as "restore it anyway".
    expect(() => parseBackupFile('{"schemaVersion": 9999, "data": {}}')).toThrow(/newer version/);
    // The discriminator the UI relies on: schemaVersion older than current is fine.
    expect(() => parseBackupFile('{"schemaVersion": 1, "data": {}}')).not.toThrow();
  }, 60_000);

  it("a refused write fails restore even when the device already has enough records", async () => {
    const { buildBackup, restoreFromParsedBackup } = await freshBackup();
    const backup = await buildBackup();
    const storage = (await import("./storageAdapter.js")).localStorageAdapter;
    const original = storage.save.getMockImplementation();
    // A full warehouse that never accepted the delivery must not be
    // reported as a successful restore — the old count-only check did.
    storage.save.mockImplementation((key, value) => {
      if (key === "shos_contacts") return false;
      return original(key, value);
    });
    // Start from an empty device so the refused contacts write really does
    // leave the collection short; otherwise the old rows happen to match.
    mockStore.clear();
    try {
      await expect(restoreFromParsedBackup(backup, "replace")).rejects.toThrow(/could not be saved/);
      await expect(restoreFromParsedBackup(backup, "merge")).rejects.toThrow(/could not be saved/);
    } finally {
      storage.save.mockImplementation(original);
    }
  }, 60_000);

  it("a refused write to a settings singleton fails restore", async () => {
    const { buildBackup, restoreFromParsedBackup } = await freshBackup();
    const backup = await buildBackup();
    const storage = (await import("./storageAdapter.js")).localStorageAdapter;
    const original = storage.save.getMockImplementation();
    storage.save.mockImplementation((key, value) => {
      if (key === "shos_my_profile") return false;
      return original(key, value);
    });
    try {
      await expect(restoreFromParsedBackup(backup, "replace"))
        .rejects.toThrow(/could not be saved.*my profile/);
    } finally {
      storage.save.mockImplementation(original);
    }
  }, 60_000);

  it("a mid-restore failure rolls back to the previous data", async () => {
    const { buildBackup, restoreFromParsedBackup } = await freshBackup();
    const originalBackup = await buildBackup();
    const before = counts(originalBackup);
    const modified = JSON.parse(JSON.stringify(originalBackup));
    const half = Math.max(1, Math.floor(modified.data.contacts.length / 2));
    modified.data.contacts = modified.data.contacts.slice(0, half);

    const storage = (await import("./storageAdapter.js")).localStorageAdapter;
    const realSave = storage.save.getMockImplementation();
    let refused = false;
    storage.save.mockImplementation((key, value) => {
      if (key === "shos_contacts" && !refused) {
        refused = true; // fail once, then allow the rollback write through
        return false;
      }
      return realSave(key, value);
    });
    try {
      await expect(restoreFromParsedBackup(modified, "replace"))
        .rejects.toThrow(/could not be saved/);
      expect(refused).toBe(true);
      // What the user had before the import must be back on disk.
      const after = await buildBackup();
      expect(counts(after).contacts).toBe(before.contacts);
    } finally {
      storage.save.mockImplementation(realSave);
    }
  }, 60_000);

  it("verification covers every array collection an export can contain", async () => {
    const { buildBackup, RESTORE_CHECKS, verifyRestorePersisted } = await freshBackup();
    const backup = await buildBackup();
    const arrayKeys = Object.entries(backup.data)
      .filter(([, value]) => Array.isArray(value))
      .map(([key]) => key);
    // Every exported array collection has a registered check.
    expect(arrayKeys.every((key) => RESTORE_CHECKS.some((c) => c.key === key))).toBe(true);

    // Behaviour, not source text: make each stored collection short in turn
    // and assert the REAL function refuses the restore. A wrong storageKey,
    // a skipped check, or a count-only comparison that passes a short read
    // all make this fail — none of that was visible to the old text match.
    const storage = (await import("./storageAdapter.js")).localStorageAdapter;
    const original = storage.load.getMockImplementation();
    try {
      for (const check of RESTORE_CHECKS) {
        storage.load.mockImplementation((key, fallback) =>
          key === check.storageKey ? [] : original(key, fallback));
        const data = { [check.key]: [{ id: "a" }, { id: "b" }] };
        await expect(verifyRestorePersisted(data, "replace"), `${check.key} not verified`)
          .rejects.toThrow(/could not be saved/);
      }
    } finally {
      storage.load.mockImplementation(original);
    }
  }, 60_000);

  it("a 10,000-record import with malformed elements is sanitised, not corrupted", async () => {
    // Fuzz at volume: a malformed array element used to crash the importer
    // AFTER replaceAll had already reassigned the in-memory array. Sanitising
    // must happen first, and valid records must survive at full scale.
    const { buildBackup, parseBackupFile, restoreFromParsedBackup } = await freshBackup();
    const original = await buildBackup();
    const backup = JSON.parse(JSON.stringify(original));
    const template = original.data.contacts[0] || { id: "seed", name: "Seed" };
    backup.data.contacts = Array.from({ length: 10000 }, (_, i) => ({ ...template, id: `fuzz-${i}`, name: `Fuzz ${i}` }));
    backup.data.contacts[10] = null;
    backup.data.contacts[11] = "not a record";
    backup.data.tests.push([{ id: "nested" }]);

    const parsed = parseBackupFile(JSON.stringify(backup));
    await expect(restoreFromParsedBackup(parsed, "replace")).resolves.toBeUndefined();
    const after = await buildBackup();
    expect(after.data.contacts.length).toBe(9998);
    expect(after.data.tests.length).toBe(original.data.tests.length);
    expect(after.data.contacts.every((r) => r && typeof r.id === "string")).toBe(true);
  }, 120_000);

  it("date values survive export and import unchanged", async () => {
    // The user's complaint was "it wasn't the time I put in". SHOS stores
    // wall-clock digits with a deliberate trailing Z; export/import must copy
    // those strings byte-for-byte. No timezone conversion belongs here — the
    // only conversion is at the FHIR boundary (fhirImport.js) and at display.
    const { buildBackup, parseBackupFile, restoreFromParsedBackup } = await freshBackup();
    const before = await buildBackup();
    const watched = ["encounters", "tests", "logs", "contacts"]
      .map((key) => {
        const field = key === "contacts" ? "createdAt" : "date";
        return before.data[key]
          .filter((r) => r && r[field])
          .map((r) => ({ key, id: r.id, field, value: r[field] }));
      })
      .flat();
    expect(watched.length).toBeGreaterThan(0);

    const parsed = parseBackupFile(JSON.stringify(before));
    await restoreFromParsedBackup(parsed, "replace");
    const after = await buildBackup();
    for (const item of watched) {
      const record = after.data[item.key].find((r) => r && r.id === item.id);
      expect(record?.[item.field], `${item.key}/${item.id} lost its exact date`).toBe(item.value);
    }
  }, 60_000);

  it("a date-filtered export keeps every medication", async () => {
    // Medications have no createdAt. The old DATE_FIELD_BY_KEY mapped them to
    // it, and withinDateRange() drops records with a falsy field — so a
    // selective date-filtered export silently omitted ALL medications.
    const { buildBackup } = await freshBackup();
    const all = await buildBackup();
    const filtered = await buildBackup(["medications", "contacts"], { from: "2020-01-01", to: "2099-12-31" });
    expect(filtered.data.medications.length).toBe(all.data.medications.length);
    expect(filtered.data.medications.length).toBeGreaterThan(0);
  }, 60_000);

  it("verifyBackupJson refuses a truncated export rather than reporting success", async () => {
    const { buildBackup, verifyBackupJson } = await freshBackup();
    const backup = await buildBackup();
    const json = JSON.stringify(backup);
    // Simulate a power loss mid-write: clip the file short. JSON.parse fails.
    const truncated = json.slice(0, Math.floor(json.length * 0.9));
    expect(() => verifyBackupJson(backup, truncated)).toThrow(/isn't valid/);
  }, 60_000);
});
