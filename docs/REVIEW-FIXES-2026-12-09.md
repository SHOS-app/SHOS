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

## Third review round — notifications and backup edge cases

8. **Medication dose snoozes were cancelled by the next sync.** A snoozed
   medication is hidden by `getDailyMedsState()`, so the sync saw nothing due
   and cancelled the fixed id the snooze had just armed. Added
   `hasActiveDoseSnooze()` (mirroring the refill guard) and the guard now
   skips the cancel while a dose snooze is live.

9. **DoxyPEP snoozes were overwritten by the next sync.** Added a persisted
   `doxyPepSnoozedUntil` preference and `isDoxyPepSnoozed()`; the sync leaves
   id 9001 alone while the snooze is live, and logging a dose clears it.
   `handleSnoozeDoxy()` is now async so the flag is written before returning.

10. **Pending snoozes survived the master switch and vacation pause.** Every
    sync applies the global gate when scheduling, but a snoozed item returns
    early on resync, so an alarm armed before the switch-off kept firing.
    `cancelAllShosNotifications()` now clears all fixed-id alarms when the
    master switch goes off or a pause starts; the safety check-in is excluded
    because it deliberately bypasses global gates. Clinic slot toggles are
    now honoured while a visit snooze is pending too.

11. **Testing reminder used UTC midnight for a local day key.** Both the
    overdue check and the schedule now use local day keys and a local
    `T00:00:00` date, matching the due-state helper that was already fixed.

12. **Date-filtered selective exports dropped every medication.**
    `DATE_FIELD_BY_KEY` mapped medications to `createdAt`, which the record
    shape does not have. Medications are now always included. Real UTC
    `createdAt` values (contacts, episodes) are converted to the user's local
    day instead of having their UTC day sliced.

13. **Import seed migration ignored a hard-stop collision.**
    `planSeedIdMigration()` reports `duplicateUserIds` for two real records
    sharing one legacy seed id. `backupMigrations.js` now refuses the rewrite
    instead of creating duplicate primary keys.

`notificationSnoozeAndOnceGuard.test.js` now covers the two fixed-id snoozes
it previously could not see; `backupService.test.js` asserts a date-filtered
export keeps every medication, and that exact date strings survive a full
export/import round trip.

## Time capture and third-party imports

- One pure module (`src/calculations/timezoneOverride.js`) owns the sign
  convention between human `+HH:MM` text and JS's minutes-behind-UTC number.
  `null` means automatic — use the device clock.
- FHIR imports now capture the source offset separately from the wall-clock
  digits (`fhirOffsetMinutes`). The displayed time is unchanged; elapsed-time
  maths can use the real instant instead of the device's current zone.
- A shared `TimezoneOverrideField` is on the dose-log correction sheet and the
  encounter form — the two record types that feed elapsed-time maths. It is
  per-record by design; a global override would break "8am local" or "every
  4 hours" for the wrong records.
- Settings → Notifications shows the device time zone and current offset as
  read-only information. There is deliberately no global timezone picker.
- Settings → Backup now shows a permanent non-blocking warning under "Export
  backup": a plain file is unencrypted and readable by anyone who gets it.
  After a successful export a short `role="status"` notice repeats that warning
  and clears itself after 9 seconds. There is no confirmation dialog and no
  extra step to export.

## Clinical wording and update check (9 Dec, option 2)

- DoxyPEP copy now says "Always take as agreed with your medical team/doctor"
  instead of telling the user to take a dose; the notification title is
  "DoxyPEP timing check", the Home banner says "window passed/closing", and the
  quick-add is "Log a DoxyPEP dose". The BASHH first-qualifying-activity
  calculation, lockout and dose-logging behaviour are unchanged.
- Retest notification says "Around 3 months since your last negative test —
  discuss retest timing with your clinic." The 90-day interval is unchanged.
- Repeated per-banner disclaimers were deliberately not added; the single
  "not a medical device / not a diagnostic tool" line on the landing page is
  the general statement.
- The native update check now matches the "build from commit" phrase in the
  release body instead of the old "Automated debug build" text, so it can see
  the current `secure` release. Tests cover both old and new wording.

## One-time consent and Play preparation (10 Dec)

- Onboarding asks once for explicit agreement to local processing of
  special-category data and the disclosed outbound calls. Only an affirmative
  tap records it; the preference stores a version and timestamp so changed
  wording can ask again. Default version is 0.
- The privacy policy explains that resetting all app data removes both the
  records and the stored agreement, after which the app asks again.
- A manual-only AAB workflow builds with a separate Play upload key. The
  existing private key remains the intended Play app-signing key so current
  `secure` installs can update; the `secure` APK path is untouched.
- Private drafts in SHOS-artifacts: Play Support account question, Data Safety
  answers, and Play signing steps. Nothing has been submitted.

## Seed-date root cause (10 Dec)

Regenerating the frozen snapshot alone was not enough: the next day's full gate
failed the same way. Root cause: eleven seed helpers built dates from UTC days
but applied local hours and then `.toISOString()`, while the snapshot compares
against local `todayAsStoredDate()`. A device whose local day differs from UTC
gets one-day drift, so untouched demo records look "real" and Clear Sample Data
keeps a demo medication. All eleven helpers now use one shared
`daysAgoAsStored` helper in fake-UTC wall-clock form, and the snapshot was
regenerated from the corrected data. Seed/clear-data tests pass.
