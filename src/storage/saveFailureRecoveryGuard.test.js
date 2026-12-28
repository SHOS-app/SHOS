// 28 Dec 2026 — real-device storage failure recovery guard.
//
// Owner report: "log all daily meds" showed "Your last change may not have
// saved" with low-storage advice even though they had few records, followed by
// blank Medication tabs. Error log showed:
//   unhandledrejection: Failed to execute 'structuredClone' on 'Window':
//     PointerEvent object could not be cloned
//   storage-save-failed: Converting circular structure to JSON ... Window
// A DOM/React event reached JSON.stringify in storage.save(). One circular
// field must never cost the whole health record, the banner must tell the real
// cause instead of blaming quota, and dose logging must confirm actual saves.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";

const store = new Map();
const localStorageMock = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  key: (i) => [...store.keys()][i],
  get length() { return store.size; },
};
const state = { unlocked: true, encryptShouldFail: false, failMessage: "", decryptValue: "[]", vaultExists: true };
vi.mock("./cryptoService.js", () => ({
  isEncryptedShape: (v) => !!v && typeof v === "object" && !Array.isArray(v)
    && typeof v.iv === "string" && typeof v.ciphertext === "string" && Object.keys(v).length === 2,
  isVaultUnlocked: () => state.unlocked,
  vaultExists: () => state.vaultExists,
  waitForVaultUnlocked: async () => state.unlocked,
  decryptFromStorage: async () => state.decryptValue,
  encryptForStorage: async (plain) => {
    if (state.encryptShouldFail) throw new Error(state.failMessage);
    return { iv: "aXY=", ciphertext: btoa(plain) };
  },
}));

const { localStorageAdapter, getStorageDiagnostics } = await import("./storageAdapter.js");

describe("save failure recovery", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", localStorageMock);
    store.clear();
    localStorageAdapter.__testOnlyReset();
    state.unlocked = true;
    state.encryptShouldFail = false;
    state.failMessage = "";
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("strips a circular DOM-event field instead of failing the whole save", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const failures = [];
    const onFail = (e) => failures.push(e.detail);
    window.addEventListener("shos:storage-save-failed", onFail);
    try {
      state.decryptValue = "[{\"medicationId\":\"med_001\",\"type\":\"dose\",\"delta\":-1}]";
      const bad = { medicationId: "med_001", type: "dose", delta: -1, onClickEvent: window };
      expect(await localStorageAdapter.save("shos_logs", [bad])).toBe(true);
      expect(failures).toHaveLength(0);
      expect(warn).toHaveBeenCalled();
      const loaded = await localStorageAdapter.load("shos_logs", []);
      expect(loaded).toEqual([{ medicationId: "med_001", type: "dose", delta: -1 }]);
      expect(getStorageDiagnostics().sanitisationLog[0].key).toBe("shos_logs");
    } finally {
      window.removeEventListener("shos:storage-save-failed", onFail);
    }
  });

  it("reports the real non-quota cause and names the storage key", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const failures = [];
    const onFail = (e) => failures.push(e.detail);
    window.addEventListener("shos:storage-save-failed", onFail);
    state.encryptShouldFail = true;
    state.failMessage = "The vault is still locked, so this was not saved.";
    try {
      expect(await localStorageAdapter.save("shos_medications", [])).toBe(false);
      expect(failures[0].key).toBe("shos_medications");
      expect(failures[0].message).toMatch(/\[shos_medications\]/);
      expect(failures[0].cause).toBe("locked");
    } finally {
      window.removeEventListener("shos:storage-save-failed", onFail);
    }
  });

  it("deduplicates repeated identical error-log entries with a count", async () => {
    const { ErrorLogRepository } = await import("../repositories/errorLogRepository.js");
    await ErrorLogRepository.clear();
    for (let i = 0; i < 10; i++) {
      await ErrorLogRepository.record({ source: "unhandledrejection", message: "PointerEvent object could not be cloned" });
    }
    const entries = await ErrorLogRepository.getAll();
    expect(entries).toHaveLength(1);
    expect(entries[0].repeatCount).toBe(10);
    await ErrorLogRepository.clear();
  });

  it("gives honest confirmation and recovery actions, never a false 'logged' toast", () => {
    const app = fs.readFileSync(path.resolve("src/App.jsx"), "utf8");
    expect(app).toMatch(/saveFailedBanner\.cause === "quota"/);
    expect(app).toMatch(/Check saved data/);
    expect(app).toMatch(/Reload app/);
    expect(app).toMatch(/getStorageDiagnostics\(\)/);

    const home = fs.readFileSync(path.resolve("src/modules/SHOS_Home_Prototype.jsx"), "utf8");
    const dash = fs.readFileSync(path.resolve("src/modules/SHOS_Medication_Dashboard_Prototype.jsx"), "utf8");
    expect(home).toMatch(/LogRepository\.createWithStatus/);
    expect(dash).toMatch(/LogRepository\.createWithStatus/);
    expect(home).toMatch(/Saved \$\{savedCount\}/);
    expect(dash).toMatch(/NOT saved/);
  }, 30_000);
});
