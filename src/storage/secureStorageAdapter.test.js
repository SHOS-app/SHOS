// secureStorageAdapter.test.js — 4 Dec 2026 data-loss guard.
//
// The old migration wrote the vault keys into localStorage, then deleted the
// very same slot. On web that could erase the only copy before the next boot,
// which then silently minted a fresh vault and made all old records unreadable.
// This test pins the three outcomes: success, fallback, and total failure.
import { describe, it, expect, vi, beforeEach } from "vitest";

let secureGetImpl;
let secureSetImpl;

vi.mock("@aparajita/capacitor-secure-storage", () => ({
  SecureStorage: {
    get: (...args) => secureGetImpl(...args),
    set: (...args) => secureSetImpl(...args),
  },
}));

const LEGACY_KEY = "shos_vault_key_slots";
const META = { slot: 1, createdAt: "2026-12-04T00:00:00.000Z" };

function makeStorage() {
  const map = new Map();
  const storage = {
    map,
    failWrites: false,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { if (storage.failWrites) throw new Error("storage full"); map.set(k, v); },
    removeItem: (k) => { map.delete(k); },
  };
  return storage;
}

async function loadAdapter(storage) {
  vi.resetModules();
  vi.stubGlobal("localStorage", storage);
  return await import("./secureStorageAdapter.js");
}

beforeEach(() => {
  vi.unstubAllGlobals();
  secureGetImpl = async () => null;
  secureSetImpl = async () => {};
});

describe("vault meta migration never deletes its own source", () => {
  it("keeps the legacy copy when both backends fail", async () => {
    const storage = makeStorage();
    storage.setItem(LEGACY_KEY, JSON.stringify(META));
    storage.failWrites = true;
    let removed = false;
    storage.removeItem = () => { removed = true; };
    secureGetImpl = async () => { throw new Error("plugin down"); };
    secureSetImpl = async () => { throw new Error("plugin down"); };

    const adapter = await loadAdapter(storage);
    const cache = await adapter.initSecureCache();

    expect(cache).toEqual(META);
    expect(storage.getItem(LEGACY_KEY)).toBe(JSON.stringify(META));
    expect(removed).toBe(false);
  });

  it("removes the legacy copy only after a verified secure write", async () => {
    const storage = makeStorage();
    storage.setItem(LEGACY_KEY, JSON.stringify(META));
    const written = new Map();
    secureGetImpl = async (k) => (written.has(k) ? written.get(k) : null);
    secureSetImpl = async (k, v) => { written.set(k, v); };

    const adapter = await loadAdapter(storage);
    const cache = await adapter.initSecureCache();

    expect(cache).toEqual(META);
    expect(storage.getItem(LEGACY_KEY)).toBeNull();
    expect(written.get("shos_vault_key_slots")).toEqual(META);
  });

  it("keeps the legacy copy when only the localStorage fallback works", async () => {
    const storage = makeStorage();
    storage.setItem(LEGACY_KEY, JSON.stringify(META));
    secureGetImpl = async () => { throw new Error("plugin down"); };
    secureSetImpl = async () => { throw new Error("plugin down"); };

    const adapter = await loadAdapter(storage);
    const cache = await adapter.initSecureCache();

    expect(cache).toEqual(META);
    expect(storage.getItem(LEGACY_KEY)).toBe(JSON.stringify(META));
  });
});
