import { describe, it, expect, vi, beforeEach } from "vitest";

let secureBackend = "secure";
let storedPassword = null;
let isNative = true;

vi.mock("./secureStorageAdapter.js", () => ({
  secureGet: async () => storedPassword,
  secureSet: async () => ({ ok: true, backend: secureBackend }),
}));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => isNative } }));

const { setAutoBackupPassword, getAutoBackupPassword } = await import("./backupPassword.js");

beforeEach(() => {
  secureBackend = "secure";
  storedPassword = null;
  isNative = true;
});

describe("auto-backup password custody", () => {
  it("accepts a real password only through the secure backend", async () => {
    expect(await setAutoBackupPassword("a-strong-password")).toEqual({ ok: true });
  });

  it("refuses a localStorage fallback rather than storing the password in the clear", async () => {
    secureBackend = "localStorage";
    const result = await setAutoBackupPassword("a-strong-password");
    expect(result.ok).toBe(false);
    expect(result.reason).toMatch(/securely/);
  });

  it("refuses short passwords and web/PWA", async () => {
    expect((await setAutoBackupPassword("short")).ok).toBe(false);
    isNative = false;
    expect((await setAutoBackupPassword("a-strong-password")).ok).toBe(false);
    expect(await getAutoBackupPassword()).toBeNull();
  });
});
