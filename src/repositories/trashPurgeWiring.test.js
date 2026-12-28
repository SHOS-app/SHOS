// trashPurgeWiring.test.js — 28 Dec 2026
//
// Hidden expired Trash remained on disk because purgeExpired() had no caller.
// TrashScreen now reclaims it on mount; this guard pins both the wiring and
// the pure retention rule (only entries past 30 days are removed).
import fs from "fs";
import path from "path";
import { describe, it, expect, vi } from "vitest";
import { localStorageAdapter } from "../storage/storageAdapter";

vi.mock("../storage/cryptoService.js", () => ({
  isEncryptedShape: (v) => !!v && typeof v === "object" && !Array.isArray(v)
    && typeof v.iv === "string" && typeof v.ciphertext === "string",
  isVaultUnlocked: () => true,
  vaultExists: () => false,
  waitForVaultUnlocked: async () => true,
  decryptFromStorage: async (v) => Buffer.from(v.ciphertext, "base64").toString("utf8"),
  encryptForStorage: async (plain) => ({ iv: "aXY=", ciphertext: Buffer.from(plain, "utf8").toString("base64") }),
}));

const ROOT = path.resolve(process.cwd(), "src");

describe("expired Trash byte reclamation", () => {
  it("TrashScreen calls purgeExpired on mount", () => {
    const src = fs.readFileSync(path.join(ROOT, "modules/settings/TrashScreen.jsx"), "utf8");
    expect(src).toMatch(/TrashRepository\.purgeExpired\(\)/);
    expect(src).toMatch(/useEffect\(\(\) => \{[\s\S]*?TrashRepository\.purgeExpired\(\)/);
  }, 10_000);

  it("purgeExpired removes only entries older than 30 days", async () => {
    localStorageAdapter.__testOnlyReset?.();
    const { TrashRepository } = await import("./trashRepository");
    const now = Date.now();
    const fresh = { trashId: "trash_fresh", moduleKey: "contacts", record: { id: "c1" }, deletedAt: new Date(now - 2 * 86400000).toISOString() };
    const old = { trashId: "trash_old", moduleKey: "contacts", record: { id: "c2" }, deletedAt: new Date(now - 45 * 86400000).toISOString() };
    await localStorageAdapter.save("shos_trash", [fresh, old]);
    await TrashRepository.purgeExpired();
    const raw = await localStorageAdapter.load("shos_trash", []);
    expect(raw.map((x) => x.trashId)).toEqual(["trash_fresh"]);
  }, 10_000);
});
