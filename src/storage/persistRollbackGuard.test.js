// persistRollbackGuard.test.js — 28 Dec 2026
//
// The "don't lose records after a certain size" guard. When localStorage hits
// its quota, storageAdapter.save() returns false (the old value on disk is
// untouched, but the repository's in-memory array has already changed). Every
// repository persist() now snapshots its collection and rolls back on false,
// so the UI cannot display a record that was never saved.
import fs from "fs";
import path from "path";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { localStorageAdapter } from "./storageAdapter";
import { ContactRepository } from "../repositories/contactRepository";

// Unlocked vault stub so a real successful save can establish lastGoodValues.
vi.mock("./cryptoService.js", () => ({
  isEncryptedShape: (v) => !!v && typeof v === "object" && !Array.isArray(v)
    && typeof v.iv === "string" && typeof v.ciphertext === "string",
  isVaultUnlocked: () => true,
  vaultExists: () => false,
  waitForVaultUnlocked: async () => true,
  decryptFromStorage: async (v) => Buffer.from(v.ciphertext, "base64").toString("utf8"),
  encryptForStorage: async (plain) => ({ iv: "aXY=", ciphertext: Buffer.from(plain, "utf8").toString("base64") }),
}));

const ROOT = path.resolve(process.cwd(), "src/repositories");

describe("failed storage writes roll back in-memory state", () => {
  it("every repository persist() snapshots and rolls back on a false save", () => {
    const files = fs.readdirSync(ROOT).filter((f) => f.endsWith("Repository.js"));
    const withPersist = files.filter((f) => fs.readFileSync(path.join(ROOT, f), "utf8").includes("async function persist()"));
    expect(withPersist.length, "guard covers every persist() site").toBe(22);
    for (const f of withPersist) {
      const src = fs.readFileSync(path.join(ROOT, f), "utf8");
      expect(src, `${f} checks the save result`).toMatch(/const __persistedOk = await storage\.save\(STORAGE_KEY, \w+\);/);
      expect(src, `${f} reads the last good on-disk value`).toMatch(/const __lastGood = storage\.getLastGoodValue\(STORAGE_KEY\);/);
      expect(src, `${f} rolls back on failure`).toMatch(/if \(__lastGood !== undefined\) \w+ = __lastGood;/);
    }
  });

  it("a quota-failed create does not leave a phantom contact in memory", async () => {
    const realSave = localStorageAdapter.save.bind(localStorageAdapter);
    const save = vi.spyOn(localStorageAdapter, "save").mockImplementation(realSave);
    await ContactRepository.__testOnlyReset?.();
    // First create goes through a real successful save, establishing the
    // last-known-good on-disk value.
    const real = await ContactRepository.create({ name: "Persisted Contact" });
    expect(real.id).toBeTruthy();
    expect(localStorageAdapter.getLastGoodValue("shos_contacts").map((c) => c.name))
      .toContain("Persisted Contact");
    // Now simulate QuotaExceededError: save returns false, old disk value intact.
    save.mockImplementation(async () => false);
    const phantom = await ContactRepository.create({ name: "Not Saved Contact" });
    expect(phantom.id).toBeTruthy(); // the caller still receives the object
    const all = await ContactRepository.getAll();
    expect(all.map((c) => c.name)).toContain("Persisted Contact");
    expect(all.map((c) => c.name)).not.toContain("Not Saved Contact");
    save.mockRestore();
  }, 10_000);
});
