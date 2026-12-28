# Owner feedback fixes — 26 Dec 2026

Dated record of the five items reported from real use on `5d28f8d` and shipped on top of `fa6f495`.

## Medication reminders

1. **Early dose cancels that day's scheduled reminder.** `fixedModeDueSlot` previously advanced a slot only when the last logged dose was at or after it. A daily 04:00 medication taken at 02:00 therefore stayed in `upcoming` and `syncMedicationReminders()` armed the 04:00 notification for a dose already taken. It now treats a dose within the existing `DOUBLE_DOSE_FLOOR_FRACTION` (half-interval) window before the next slot as covering that slot, so the next reminder is the following day's slot. Guarded by `src/calculations/medicationMissedDailyDose.test.js` and the end-to-end `src/calculations/earlyDoseReminderGuard.test.js` (both use real log shapes, not a bare med fixture).
2. **Taking an individual medication withdraws the current due notification.** `logDose` now awaits `syncMedicationReminders(true)`, which explicitly cancels the fixed-id notification before rescheduling unless an active dose snooze owns it. Fixed-id scheduling alone could leave a stale body listing a consumed medication when `shouldAnnounceDue` returned early. Bulk-log uses the same path.

## Locations

3. **Home's Locations shortcut opens Locations, not the Settings root.** `App.jsx` passed `initialScreen="locations"`, but `SettingsScreen` initialised `showLocations` to `false`. It now reads `initialScreen` like Calendar and About.
4. **Locations show their linked records.** `LocationsScreen` already computed `usedByCount` and discarded it. It now builds real encounter and clinic-visit links per location, shows "Used in N records" with date-sorted chips that deep-link to the exact record through `onNavigateToRecord`, and offers an "Edit locations" button that opens Manage Lists directly into the Locations registry (`initialRegistry`).

## Global Search

5. **Kink-first search.** Global Search already fuzzy-matched `statedKinks` and `kinksInvolved`, but rows did not say which kink matched and there was no way to browse by kink. Results now carry `kinkPairs`; encounter rows carry attendee names (`detail`) alongside their date, and result rows show the matched kink, who and when. Chips built from kinks actually present in the index filter contacts and encounters by kink, with or without a typed query. Anonymise mode still masks contact names and attendee names. Guarded by `src/components/globalSearchKinkGuard.test.js` against real seed data.

## Second-pass extrapolation fixes

Found by checking adjacent paths for the same defect classes:

- **Global Search cap applied before grouping.** `sorted.slice(0, 30)` could erase undated Contacts entirely on a common kink with >30 dated matches, breaking "find who". Replaced with `capResultsPerType(sorted)`, capping each type separately while preserving order.
- **Kinks stored only in `activityDetails`.** Encounters can carry `kinkId` in `activityDetails` as well as `kinksInvolved`; the index now unions both before resolving names, deduplicated by id.
- **Anonymise mode in `LocationsScreen`.** The directory now masks location names, types, addresses, linked contact names and linked encounter/visit titles, and disables Copy/Maps under Anonymise. Added to `anonymiseCoverageGuard.test.js`.
- **Archived locations and Back path.** Archived locations are excluded from the directory; "Edit locations" now stacks Manage Lists above Locations so Back/Close returns to the directory rather than the Settings root.
- **Dose Undo/Redo reminder sync.** `undoLastLog` and `redoLastUndo` now await `syncMedicationReminders(true)`, so the due notification is rebuilt immediately rather than up to 60s later on the poll.

## Mechanical sweep of dose write paths

Auditing every `LogRepository.create/void/unvoid` call site found the same
stale-notification defect on four more paths, plus one date-convention drift:

- Home's `logMedicationDose` and `logAllDueDailyMeds` now await
  `syncMedicationReminders(true)` instead of firing an unawaited plain sync.
- `handleTakeDoxyDose()` in `doxyPepSync.js` now also resyncs daily medication
  and refill reminders after logging its dose.
- `saveCorrection` and `voidCorrection` in the Medication Dashboard now resync
  due and refill reminders after changing or voiding a dose log.
- `handleMarkRefillCollected` now writes `nowAsStoredDateTime()` plus
  `tzOffsetMinutes`, matching the app's fake-UTC wall-clock convention rather
  than real UTC (which would display an hour off during BST).

## Medication record write paths

The same sweep over `MedicationRepository.create/update/archive/unarchive/delete`
found the same stale-notification class on record mutations. `saveMedication`,
`createMedication`, `archiveMedication`, `unarchiveMedication`, and
delete/undo/redo now all await `syncMedicationReminders(true)` and call
`syncRefillReminder()`, so the fixed-id due notification cannot keep naming a
medication that was renamed, rescheduled, archived or deleted. Guarded by an
exact count of 13 replacing-sync sites plus per-function checks in
`earlyDoseReminderGuard.test.js`.

## Final local-day and Anonymise sweep

- Four default-form dates (Vaccinations x2, Symptom Log, Measurements) and one
  Vaccinations "(OVERDUE)" comparison built "today" from
  `new Date().toISOString().slice(0, 10)`, which is tomorrow's local day
  between 23:00 and midnight in BST. All now use `nowAsDateString()` (local
  getters), already imported in each module. Guarded by
  `src/calculations/localDefaultDateGuard.test.js`.
- Global Search's passive kink chip row is hidden under Anonymise mode:
  typing a kink still searches as before, but the vocabulary is no longer
  advertised on a screen handed to someone else.

## Settled Locations design (26 Dec)

`LocationsScreen` is now the single home for saved places: type chips plus
query filter (`filterLocationsForDirectory` in `locationDirectory.js`), linked
encounter/visit tap-through, Copy address and Open in Maps, plus inline
Add/Edit/Archive through `LocationEditor`. Editing uses local form state with
explicit **Save** and **Cancel** — no silent on-blur writes — and Archive is a
two-step confirmation (archive, not hard delete). The directory reloads
through `LocationsRepository` after a save or archive. Manage Lists remains
available as the registry-level editor and is reachable from the header. All
edit/add/archive controls and identifying text are hidden under Anonymise mode.
Design recorded in `docs/DESIGN-MANUAL.md` §10.3 and guarded by
`src/components/locationsEditorGuard.test.js`.

## 27 Dec audit/build decisions (owner-approved)

- **Single Locations editor unified.** Retired `ManageListsScreen`'s on-blur
  `LocationExtraFields` editor; its Locations row now delegates to
  `LocationsScreen` / `LocationEditor`. Custom location types, type filtering
  and explicit Save/Cancel live in one place.
- **Anonymise coverage extended to settings sub-screens.** `ManageListsScreen`,
  `LocationEditor` and `StatsScreen` now consult `useAnonymiseMode()` and mask
  real names/addresses; `anonymiseCoverageGuard.test.js` pins the expanded set.
- **Reciprocal encounter → location backlink.** Encounter detail's saved
  location is now a tappable chip opening the Locations directory; attendee
  chips already opened contact cards.
- **Inline provenance audited, not rebuilt.** Home's `StatusRing` info bubbles,
  `JargonNote` bubbles (BASHH 2023/2025, qualifying activity, 2-1-1, role axes),
  `StatsScreen`'s `StatRow` explanations, and the encounter PrEP/DoxyPEP context
  notes already explain every derived figure at the point of use. No duplicate
  affordance added.
- **Small a11y gaps closed.** WCAG 2.5.8: five tap-to-reveal info affordances
  raised to ≥24px hit targets (Home ring buttons, `JargonNote`,
  `HivStatusNote`, `SymptomSelfCareNote`) with matching negative margins so
  visual layout is unchanged. WCAG 3.2.6: fixed relative order of
  Settings' Guide/Glossary rows pinned by a guard. The WCAG 1.4.12 text-spacing
  override check was later run across 23 screens in `scripts/visual-parity.cjs`
  (0 horizontal overflow, 0 clipped labels); no speculative CSS change was made.
- **Device pass:** `docs/DEVICE-PASS-27DEC.md` holds the checklist; its 27–28 Dec
  outcome (sanitised) is recorded on the `device_pass_27dec` axis of
  `audit-tracker.json`, with private evidence outside the repo.

## 27 Dec second pass — dots, badge, docs and forms

- **Web/PWA badge aligned with the active dot.** `updateAppBadge` now receives
  `totalDueCount - outstandingAcknowledged.count`, so an in-app-only
  acknowledgement no longer leaves a badge count behind.
- **Healthcare status dots standardised to 8px** across Testing, Vaccinations,
  Symptom Log, Timeline and Clinic Visits. Clinic visits now renders the
  documented 4-state dot (red positive linked test, amber follow-up due/soon,
  accent future appointment, muted completed) via `reviewStatusFor`;
  Vaccinations now fades older doses with an "Older dose" pill using the same
  90-day / two-most-recent rule as Testing, without changing dot meaning.
- **Audit-doc reconciliation:** `audit-tracker.json` (19 Nov → 27 Dec;
  "Encounters search pending" corrected) and `docs/audits.md` (t184 `minHeight:44`
  note reconciled against the pool list). `onboarding_verified: 0` stays honest.
- **Form structure audited, not duplicated:** both Encounters and Contacts edit
  sheets already use three contextual `FormTabs` groups with progressive
  disclosure and draft autosave, which satisfies the requested
  Calgary-Cambridge-style grouping without field reorder. Pinned by
  `formFlowGuard.test.js`.
- **Still deferred:** the four Healthcare lists' grouped chip cloud, summary
  footer and 10px icon byline (`DESIGN-MANUAL.md` 10.3) — visual redesign needs
  browser/device eyes; 23 measured sub-24px target outliers; human TalkBack
  conformance pass.

## 27 Dec third pass — custom time, dot CVD, rating quick-fill, Stats trends

- **Retroactive dose logging (batch + individual).** `storedDateTimeFromLocalInput`
  and `isFutureStoredDateTime` in `dateInputHelpers.js` convert a
  `datetime-local` wall-clock value into the app's fake-UTC stored format
  without ever constructing a Date from it, and reject future times. Home and
  Medication Dashboard gained "Log all daily meds at custom time"; each
  MedicationCard gained a "Time" button for a single backdated dose. Both
  paths pass `tzOffsetMinutes`, so a 2-hours-ago catch-up survives BST/DST.
- **Active-dot CVD/dark-mode gaps closed.** `ACTION.goldDark` (9.17:1 on
  `DARK.surface`) and `CVD_SAFE_PALETTE.gold` (3.37:1 on white, distinct from
  CVD actionRed) now own the meaning-bearing nav dot; its shape changed from a
  filled circle to a hollow gold ring so it is not hue-only against filled
  healthcare status dots. `designTokens.js`'s comment no longer calls gold
  "purely decorative".
- **Encounter rating quick-fill.** Per-encounter rating stays the owner of the
  fact; an unrated encounter with a primary attendee offers "Same as last time
  (N)" derived from the most recent rated encounter for that contact.
- **Deterministic Stats trends** (no API/AI commonalities, no cloud):
  `statsTrends.js` adds `getRatingTrendByContact`, `getMissedDoseTrend` (once-
  daily meds, scheduled days without a logged dose) and `getLocationTrend`
  (encounters + clinic visits), rendered in StatsScreen with honest
  descriptions and Anonymise masking.
- **Already shipped, no duplicate built:** attendee-based location suggestions
  in the encounter form (`RegistrySinglePicker`), existing adherence/activity/
  contact/kink trends in Stats, and both forms' three `FormTabs` groups.

## 27 Dec fourth pass — button state contrast

Measured WCAG contrast failures in button/chip states, fixed at the token level
with no layout rewrite (`buttonContrastGuard.test.js` computes the ratios and
pins each site):

- `TrashScreen` text buttons used raw `ACCENTS.medication` on `DARK.surface`
  (**1.50:1**); now resolve the dark companion `#5B85F5` (**4.95:1**).
- Contacts' disabled Save button put white text on `T.textDisabled` (**3.42:1**
  in dark mode); `btnStyle` now has a themed disabled state using
  `T.textSecondary` on `T.surfaceVariant` (**7.64:1** dark, **5.0:1** light).
- Filled home chips/buttons used `ACCENTS.home #008585` with white text
  (**4.47:1**); now use `ACCENT_TEXT_SAFE.home #007373` (**5.68:1**) in
  `AutomaticBackupsScreen`, `ShareScreen` and `PrivacyScreen`. Share's outline
  button resolves its dark accent too.
- Contacts' filled chips used `ACCENTS.contacts` with white text (**4.27:1**
  under the CVD preset); now use `ACCENT_TEXT_SAFE.contacts` (**5.4:1**).

Left deliberately unchanged: `<select>` controls where the code documents they
drive icons or technical state, and legacy-only fields (real data can be
reallocated through the existing export/import path). The fifth pass later
labelled the two user-facing Stats filter `<select>`s (`select-name` axe finding).

## 27 Dec fifth pass — beta automata & cross-module parity

Four local automata now run on demand against a production preview build
(no cloud service, no external AI sees data): `scripts/beta-sim.cjs`
(5 personas / 22 checks + axe), `scripts/visual-parity.cjs` (23 screens: header
icon geometry, hit targets, TalkBack phrasing proxy, WCAG 1.4.12 spacing
override, axe), `scripts/static-parity.cjs` (helper duplication, tone/comfort
sweep, secondary-screen coverage), and `scripts/longevity-sim.cjs`
(`npm run beta:longevity`, out-of-band), which adds three challenged
time/data-shape scenarios: 24-month volume
+ backup round-trip + post-import ID counter; near-quota rollback + expired
Trash byte leak; and a same-timezone UK DST clock jump. All 23 checks green,
0 page errors; measurements, real findings and explicit browser-only
non-claims are in `docs/audits.md` and `audit-tracker.json`
(`longevity_walkthrough`).

## 28 Dec — owner-reported fixes and storage safety

- **No phantom writes when storage fills:** `storageAdapter` remembers the
  last good value per key; all 22 repository `persist()` functions roll back
  in-memory state on a failed save. Hidden expired Trash is purged on open,
  and a near-quota warning appears in Backup & Export and Trash.
- **Folder permission remembered:** `lastExportFolder` was saved but never
  read; chosen-folder export now reuses it and only re-picks if permission
  lapses.
- **Locations:** legacy emoji-tagged types canonicalised so "His Car" no
  longer appears twice, plus an **Untyped** filter chip.
- **Dark-mode Save / "+ Add":** white-on-off-white 1.12:1 replaced with green
  fills (8.58:1 light / 4.95:1 dark with white text).
- **Small tap targets:** Back chevrons to 44px, banner/demo actions to ≥28px,
  Resources edit pencils and compact chips to ≥24px, favourite star to 26px;
  visual-parity outlier screens fell 23 → 12.
- **Beta v2:** longevity-sim extended to 5 scenarios / 30 checks (double-merge
  idempotency, London → New York backup re-import); new `scripts/theme-parity.cjs`
  measured 5 dark+CVD contrast failures for the next bounded batch. Full
  details in `docs/audits.md`.

## 28 Dec second pass — search filters, dark/CVD contrast, changelog

- **Global Search:** permanently visible kink buttons replaced by a
  shopping-style **Filter & Sort** menu (Sort, Record types, Date presets +
  From/To, Kinks, People, Age bands), with Anonymise hiding the passive
  vocabularies.
- **Dark + colour-blind contrast:** systematic two-role token split
  (`DARK_TEXT_SAFE` for text on dark, `WHITE_TEXT_FILL_SAFE` for white-text
  fills) fixed all five measured failures plus Settings link/note clashes;
  `scripts/theme-parity.cjs` now reports 15 checks / 0 failures across 5
  modules and 7 Settings sub-screens, including inline text and link states.
- **Changelog:** plain-English "What's new" section in Settings → About →
  Version, mirrored in `public/changelog.json`.
- **Real-device save-failure recovery (28 Dec):** the "may not have saved"
  banner was reporting a circular DOM/React event in `JSON.stringify` as if it
  were a storage-full error, and blanked Medication tabs in that session.
  `storageAdapter.save()` now strips non-serialisable fields rather than losing
  the record, names the real cause and key, and provides **Check saved data**
  and **Reload app**; dose logging confirms actual saves; repeated identical
  error-log entries collapse into one with a count.
- **Small tap targets:** Contacts status dots/method badges, banner Select
  toggles, info swatches and Calendar chevrons raised to >=24px without changing
  visual layout (visual-parity outliers 12 screens → 6, all remaining inline
  links exempt under WCAG 2.5.8).
- **Duplicate fields / entries (owner clarification of "redundancy"):** Global
  Search presets and From/To are now one mutually exclusive Date filter;
  `"Mouth swab"` consolidated into `"Throat swab"` and the dead `injectionSite`
  option list retired (with one-time migration for existing installs); the
  duplicate dose-reminders ON/OFF switch removed from Medication settings,
  leaving one control in Settings → Notifications. Deliberately distinct splits
  (symptom vocabulary vs occurrences, saved place vs one-off location, etc.) are
  listed with their reasons in `docs/audits.md`.
