# Review fixes — 9 Dec 2026

Two read-only reviews of the clean public repo found six concrete defects.
All are fixed here. The work is private-data-free and demo data only.

Owner feedback from the notch pass: the Contacts banner icons were too
cramped. `SHOS_Contacts_Prototype.jsx` now passes `actionsGap={10}` instead
of `2`, and `moduleBannerGuard.test.js` pins that value. The shared default
(14) and Healthcare's measured gap (4) are unchanged.

## Fixed in the first batch

1. **Restore failure copy was a lie.** `verifyRestorePersisted()` runs after
   every repository has already been written. Its error said "your existing
   data has not been changed — nothing was overwritten", which is false when
   an earlier write succeeded and a later one failed. The message now says
   some data may already have been written and tells the user to check.

2. **Two tests asserted source text instead of behaviour.**
   `backupService.test.js` string-matched `key: "…"` inside a slice of
   `backupService.js`; `backupMigrations.test.js` kept its own
   `REAL_COLLECTIONS` literal and asserted only that it contained
   `"medications"`. Neither could catch a wrong storage key or a skipped
   check. `RESTORE_CHECKS` and `RECORD_MIGRATIONS` are now exported, and the
   tests exercise the real registries: each stored collection is made short
   in turn and the real `verifyRestorePersisted()` must reject.

3. **Disclosure-level copy promised widget coverage it does not provide.**
   `disclosureLevel.js` blurred "Notifications and widgets…" and "Full detail
   on the lock screen and home screen", directly contradicting PrivacyScreen's
   correct statement that widgets are not covered by this setting. The copy
   and the module header now say notifications only, and
   `disclosureCopyGuard.test.js` asserts the exported blurbs themselves, not
   just the screen file.

4. **Web update checks ignored the user's toggle.** The privacy policy says
   update checks can be turned off, but both web fetches (`version.json` and
   the GitHub releases API) ran unconditionally. They now go through
   `shouldCheckUpdatesWeb()` in `src/calculations/webUpdateGate.js`, which
   reads the same `updateCheckEnabled` preference the native checker honours.
   The decision is pure and tested directly; a guard asserts both fetches
   are behind it.

## Fixed in the second batch (issue 2)

5. **Partial restore had no rollback.** `restoreFromParsedBackup()` now takes
   a snapshot through the app's own `buildBackup()` (with `redactSecrets:
   false`, so a PIN verifier is not stripped) before any write. If a write or
   the read-back verification fails, it restores the snapshot and says
   plainly whether the rollback succeeded. A test refuses one write midway
   and asserts the previous record count comes back.

6. **Singleton stores were not read back.** `verifyRestorePersisted()` only
   checked array collections. A new `SINGLETON_CHECKS` registry covers the 13
   object/string stores (`myProfile`, `privacySettings`, option lists, custom
   groups, resources, three preference objects, measurement preferences,
   module colours, dark mode, clinic-card visibility) and compares the fields
   the backup actually supplied. Extra defensive-default fields are ignored;
   the two App Lock flags the restore deliberately demotes are excluded.

   That check immediately caught a real bug: `buildBackup()` exports dark
   mode as a boolean, but `restoreBackup()` only accepted a string, so the
   preference was silently never restored. Both forms are now accepted and
   the setter always writes on restore, even when the value equals the
   in-memory default.

7. **Quarantine could be cleared while a repository held a stale empty
   cache.** `storageAdapter.load()` used to clear a key's quarantine on any
   later successful read. A repository handed `emptyLike(fallback)` on the
   failed read keeps that empty array cached and never re-reads, so a save
   could write it over the still-present real ciphertext. Quarantine now
   lasts for the process; a fresh app start re-reads cleanly. `Reset all app
   data` still clears it immediately. The test that asserted self-healing
   now asserts the fail-closed behaviour instead.
