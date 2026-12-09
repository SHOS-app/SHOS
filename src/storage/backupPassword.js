// Auto-backup password custody.
//
// The password for encrypted automatic backups is held in the device keystore
// (Keychain/Keystore via @aparajita/capacitor-secure-storage). It is never
// stored in localStorage: secureSet() HAS a localStorage fallback, and a
// backup password in a readable web slot would defeat the point. Web/PWA
// therefore has no encrypted auto-backup; manual encrypted export still works.
//
// There is no password recovery by design. The setup UI must make the user
// save it outside the phone before enabling auto-backup.

import { secureGet, secureSet } from "./secureStorageAdapter";

export const AUTO_BACKUP_PASSWORD_KEY = "auto_backup_password";

export async function autoBackupPasswordAvailable() {
  try {
    const { Capacitor } = await import("@capacitor/core");
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function setAutoBackupPassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    return { ok: false, reason: "Password must be at least 8 characters." };
  }
  if (!(await autoBackupPasswordAvailable())) {
    return { ok: false, reason: "Encrypted auto-backup is available only in the installed Android app." };
  }
  const result = await secureSet(AUTO_BACKUP_PASSWORD_KEY, password);
  if (!result.ok || result.backend !== "secure") {
    return { ok: false, reason: "This device could not store the password securely. Nothing was enabled." };
  }
  return { ok: true };
}

export async function getAutoBackupPassword() {
  if (!(await autoBackupPasswordAvailable())) return null;
  return secureGet(AUTO_BACKUP_PASSWORD_KEY);
}
