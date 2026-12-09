// secureStorageAdapter.js
//
// Wraps @aparajita/capacitor-secure-storage for use by cryptoService.
// On native (Android/iOS), data is stored in the hardware-backed Keystore.
// On web, falls back to localStorage (same as before).
//
// The API is async. Callers that need synchronous access should cache
// the value in memory and refresh from secure storage on startup.

import { SecureStorage } from "@aparajita/capacitor-secure-storage";

const PREFIX = "shos_";
// CHANGED 4 Dec 2026: the old fallback wrote to PREFIX + key, which is the
// SAME slot the migration later deleted (PREFIX + "vault_key_slots" ===
// "shos_vault_key_slots"). On web that could erase the only live copy. The
// fallback now uses a distinct slot, so migration can never delete its own
// source.
const FALLBACK_PREFIX = "shos_secure_fallback_";

let _cache = null;

export async function secureGet(key) {
  try {
    const val = await SecureStorage.get(PREFIX + key);
    return val ?? null;
  } catch {
    // Fallback to localStorage on web or if plugin unavailable. Read the
    // distinct fallback slot first, then the legacy plaintext slot so old
    // data stays readable during migration.
    for (const slot of [FALLBACK_PREFIX + key, PREFIX + key]) {
      try {
        const raw = localStorage.getItem(slot);
        if (raw) return JSON.parse(raw);
      } catch {
        // Try the next slot.
      }
    }
    return null;
  }
}

/**
 * @returns {Promise<{ok: boolean, backend: "secure"|"localStorage"|"none"}>}
 * Callers that only need to fire-and-forget can ignore the result; the
 * migration below depends on it and must never treat a failed write as done.
 */
export async function secureSet(key, value) {
  try {
    await SecureStorage.set(PREFIX + key, value);
    return { ok: true, backend: "secure" };
  } catch {
    try {
      localStorage.setItem(FALLBACK_PREFIX + key, JSON.stringify(value));
      return { ok: true, backend: "localStorage" };
    } catch {
      return { ok: false, backend: "none" };
    }
  }
}

// Synchronous cache for readVaultMeta (used by many sync callers).
// Call initSecureCache() at startup to populate.
export function getCachedVaultMeta() {
  return _cache;
}

export function setCachedVaultMeta(meta) {
  _cache = meta;
}

export async function initSecureCache() {
  _cache = await secureGet("vault_key_slots");
  // Migrate from the legacy localStorage slot only after a verified write.
  if (!_cache) {
    try {
      const raw = localStorage.getItem("shos_vault_key_slots");
      if (raw) {
        const parsed = JSON.parse(raw);
        const written = await secureSet("vault_key_slots", parsed);
        // Read from the SECURE backend directly. secureGet() would fall back
        // to the legacy slot we are about to delete, so a failed write could
        // "verify" itself against the source and then erase it.
        const readback = written.ok ? await (async () => {
          try { return await SecureStorage.get(PREFIX + "vault_key_slots"); }
          catch { return null; }
        })() : null;
        const verified = !!readback && JSON.stringify(readback) === JSON.stringify(parsed);
        // Cache from the SOURCE, never from a possibly-failed readback. A
        // failed migration must not look like a fresh vault to bootUnlock.
        _cache = parsed;
        // Only the real secure backend owns a separate copy; the localStorage
        // fallback is the legacy slot's sibling, so deleting here would be
        // throwing away the only good copy on web.
        if (verified && written.backend === "secure") {
          localStorage.removeItem("shos_vault_key_slots");
        }
      }
    } catch {
      // The legacy value remains the source of truth; do not delete it.
    }
  }
  return _cache;
}
