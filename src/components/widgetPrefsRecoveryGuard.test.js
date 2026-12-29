// widgetPrefsRecoveryGuard.test.js — 29 Dec 2026. After an Android Auto-Backup
// restore, EncryptedSharedPreferences' Keystore master key does not transfer.
// WidgetPrefs.get() must delete the widget prefs AND both Tink keyset pref
// files before retrying; deleting only PREFS_NAME left widgets permanently
// blank with no in-app recovery.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const src = fs.readFileSync(path.resolve("android/app/src/main/java/com/shos/app/widget/WidgetPrefs.java"), "utf8");

describe("WidgetPrefs Keystore-loss recovery", () => {
  it("deletes the two Tink keyset pref files alongside the widget prefs before retrying", () => {
    expect(src).toContain('static final String PREFS_NAME = "shos_widget_prefs"');
    expect(src).toContain('"__androidx_security_crypto_encrypted_prefs_key_keyset__"');
    expect(src).toContain('"__androidx_security_crypto_encrypted_prefs_value_keyset__"');
    const start = src.indexOf("context.deleteSharedPreferences(PREFS_NAME)");
    expect(start).toBeGreaterThan(-1);
    const recovery = src.slice(start, src.indexOf("SharedPreferences retry = create(context)", start));
    expect(recovery).toContain("KEY_KEYSET_PREFS");
    expect(recovery).toContain("VALUE_KEYSET_PREFS");
  });

  it("still fails closed (returns null) rather than writing plaintext", () => {
    expect(src).toMatch(/catch \(Throwable second\)[\s\S]*?return null;/);
  });
});
