// storageHeadroom.js — 28 Dec 2026
//
// This app's only storage ceiling is the device browser/WebView's localStorage
// quota (~5-10 MB depending on engine; see storageAdapter.js). Attachments
// (base64 file data) are the one thing that can push toward it, and a failed
// write loses the NEW record (the old value stays on disk). Warn plainly
// before the ceiling instead of only after a write fails.
export const CONSERVATIVE_QUOTA_BYTES = 5 * 1024 * 1024;

export function getStorageHeadroom(totalBytes, quotaBytes = CONSERVATIVE_QUOTA_BYTES) {
  const ratio = quotaBytes > 0 ? totalBytes / quotaBytes : 0;
  if (ratio >= 0.9) return { ratio, level: "critical" };
  if (ratio >= 0.75) return { ratio, level: "warn" };
  return { ratio, level: "ok" };
}

export function storageHeadroomMessage(level) {
  if (level === "critical") {
    return "Storage is almost full. Export a backup now, then remove large attachments or old records — otherwise your next change may not save.";
  }
  if (level === "warn") {
    return "Storage is getting full. Export a backup and consider removing large attachments or old records before adding more.";
  }
  return "";
}
