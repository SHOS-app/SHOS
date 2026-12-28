# Device release pass — 27 Dec 2026

Owner-approved pass to run when a phone is connected. This section is the
checklist; the completed 27–28 Dec outcome is recorded under **Outcome** below.
Keep all screenshots, backups, logs
and device dumps in private storage (`SHOS-artifacts/`), never in this repo.

**Hard constraints**
- Never unlock the phone or change rotation lock for adb (L-144). Keep MAA Redux open.
- `adb devices` was empty at planning; wireless debugging may need the owner to re-enable it.
- Capture the old build's state **before** installing the new APK.

## Steps

1. **Connect and capture baseline.** Confirm `adb devices` shows the phone; read
   the app's error log through the UI and save `logcat -d` privately. Export a
   fresh encrypted backup of the currently installed build (`5d28f8d`) into
   private storage.
2. **Install the new secure build.** `adb install -r SHOS-artifacts/releases/SHOS-secure.apk`
   (rebuild/download the current `secure` release first so it contains all 27 Dec
   commits). Confirm `com.shos.secure` version and that placed widgets persist.
3. **Upgrade/restore round-trip (the offline equivalent of a DB migration test).**
   Restore the step-1 encrypted backup into the new build and verify record
   counts, widget tiers and that no "sample data" screen appears. Error log must
   stay clean.
4. **Process-death pass.** Enable *Don't keep activities*. Open a dirty form or
   draft, background the app, open two heavy apps, return: draft must survive
   and App Lock must relock according to policy. Turn the setting back off.
5. **Airplane-mode pass.** With connectivity off, boot/unlock, log a dose,
   export a backup, and check the error log — no crashes, no lost writes, no
   spinner locked on a network call.
6. **TalkBack and widgets.** Traverse Home → Locations → Encounters → Settings
   with TalkBack; re-add any missing widgets on `com.shos.secure` and verify
   their Full/Redacted tiers and tap destinations.
7. **27 Dec fix spot-checks.**
   - Daily 04:00 med taken early on day 2: no 04:00 reminder that day; next is day 3.
   - Individual "Take" on one of several due meds: notification body drops the consumed med.
   - Home → Locations opens Locations directly; type chips + query filter work;
     Edit shows Save/Cancel with no on-blur writes; Archive confirms; linked
     encounter chips open the exact encounter.
   - Encounter detail → saved location chip opens Locations; attendee chips open contacts.
   - Global Search → kink chips filter contacts + encounters, rows show matched
     kink/who/when, and chips hide under Anonymise.
   - Anonymise → Manage Lists and Stats show no real contact/location names.
   - Device-time switch is in Settings → Preferences, not on the encounter form.

Record PASS/FAIL per step in the private handoff and session bus; do not put
device identifiers or personal records in public docs or issues.

## Outcome (27–28 Dec, sanitised)

Verified APK for commit `9c19b36` (published `secure` release checksum matched)
installed over the previous build with `adb install -r`; real records and all
8 widget placements/tiers (`Full`) were preserved. Fresh plain backup exported
from physical device storage and restored via the real Replace all data UI;
record counts, widget tiers and integrity check ("Broken references: None
found") stayed intact with no app crash. Process-death draft survival passed
with the test setting restored afterwards. Sampled 27 Dec spot-checks passed:
44px header icon targets, Home → Locations direct with type chips, linked
record chips and explicit Save/Cancel editor, legible muted dashed shortcut,
custom-time batch control, Global Search kink chips, Encounter 3-tab form with
rating quick-fill and the device-time switch correctly located in Settings →
Preferences. TalkBack/widget checks are partial (read-only labels and widget
tiers verified; human swipe traversal still needed). Airplane mode was skipped
at the owner's instruction. Full step-by-step results and private evidence stay
outside the repo; the coverage axis is `device_pass_27dec` in
`audit-tracker.json`.
