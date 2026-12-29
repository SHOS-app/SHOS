# SHOS-V2 — Current plan

This is the canonical queue for what comes next. Detailed item descriptions live
in `BACKLOG.md`; the dated record of shipped work lives in `docs/HISTORY.md`;
the audit index lives in `docs/audits.md` with `audit-tracker.json`.

## Current queue

1. **Remaining measured follow-up from `docs/audits.md`:** native notification
   timing on a real phone (device-only). The reported Home "~15 s idle render"
   was traced on 29 Dec to a case-sensitive `waitForFunction` marker against
   CSS-uppercased `innerText`: Home actually commits in **23 ms** (bound added).
   Long lists are paged (Encounters nav 5,621 → ~316 ms, 1,000 → 40 cards;
   Testing 200 rows → 40 with configurable 20/40/80/160 defaults); Global
   Search caps at 30 results/type. Quiet hours have pure unit coverage and
   crypto migration now has a failure-injection + retry smoke flow.
   Small tap targets were cut from 12 outlier screens to 5 / 12 targets
   (all remaining are inline links exempt under WCAG 2.5.8), and the real-
   device save-failure/circular-event blank-screen defect was fixed with
   honest recovery actions.
   Storage safety (no phantom writes, expired-Trash purge, near-quota warning),
   folder-permission memory, canonical location types + Untyped filter,
   dark-mode green Save/Add, the highest-count tap targets, Global Search
   Filter & Sort menu, two-role dark+CVD colour safety (15 checks / 0 failures),
   the plain-English About changelog, and duplicate-field/entry consolidation
   were shipped in the 28 Dec batches.
   On 29 Dec the owner set the B-tier order `2&3>5>4`: FHIR integrity +
   Healthcare list consistency, then store polish, then contained wide-screen
   polish (820px desktop threshold, 10/10 tablet parity checks, Contacts
   contrast fix). Widget redesign was already shipped on 20 Oct.
2. **Remaining device-only release checks** (human/owner-gated; TalkBack left
   for end/later by owner instruction): airplane-mode pass (skipped at owner
   request), unsampled notification-timing checks (early-dose cancellation,
   individual Take body), and a human TalkBack swipe traversal at the end.
   The 27–28 Dec pass completed install, upgrade/restore round-trip, process
   death and sampled spot-checks on `9c19b36` (sanitised outcome in
   `docs/DEVICE-PASS-27DEC.md` and `audit-tracker.json` → `device_pass_27dec`).
   Live checklists: `docs/DEVICE-TESTING.md` and `docs/DEVICE-PASS-27DEC.md`
   (`DEVICE-TEST-CHECKLIST.md` is a historical 30 Sep snapshot). Owner Play
   release actions after the 9 Dec signing cut are in
   `docs/RELEASE-DECISIONS.md` §7.

## Remainder plan (28 Dec 2026 — revised after read-only challenge)

Owner authorised **full long-list work, thorough rather than quick**, plus an
accessibility and futureproofing plan. Order: measurement isolation → zero-
coverage unit tests → repository + list work → owner/adb gates. Nothing below
changes record schemas.

**Batch 0 — Measurement isolation and doc reconciliation (first, no UX change)**
- `scripts/longevity-sim.cjs:383–402` currently confounds Home mount with
  unmounting 1,000 rendered EncounterCards and `dismissPrompts` (`t1` starts
  before `nav(page, "Home")`). Split into (a) fresh-boot Home mount on the
  volume fixture and (b) Encounters nav/render, and assert a bound on each.
- Replace the `> 20` visible `"Simulated encounter"` card assertion
  (`:385–386`) with a full-dataset integrity check (repository/export counts)
  plus a bounded rendered-card count, so correct pagination is not red.
- Reconcile stale figures: `audit-tracker.json` (`remaining_sub_24px_target_outliers`
  12 → 6; longevity "expired Trash bytes persist" → reclaimed 3,953,143 →
  3,620,115 chars), `docs/audits.md` "Remaining: 12" → 6 and the superseded
  8 Dec debug-signing note → §7.

**Batch 0b — Quiet-hours unit coverage (cheap, zero coverage today)**
- `isWithinQuietHours` / `quietHoursEndAfter`
  (`src/repositories/notificationPreferencesRepository.js:101–127`) have no
  test references anywhere; `scripts/smoke-test.cjs` already covers App Lock
  cycles, so do not duplicate that in beta-sim. Add pure tests for
  midnight-wrapping, same-day, zero-length windows and deferral, plus one
  browser quiet-hours cycle using `setSystemTime`/`fastForward` (never
  `page.clock.runFor` timer storms — `scripts/longevity-sim.cjs:427–428`).

**Batch A — Long-list work (owner-authorised, thorough)**
- **Never window full-corpus derivations.** Home renders summary tiles/rows,
  not an encounter list; its ring (`SHOS_Home_Prototype.jsx:264–328`), active
  session tally (`:455–480`), `lastEncounter` (`:787–789`), and
  `doxyPepSync.js:53,205`, `backupService.js:319`, `registryUsage.js:91`,
  `orphanReferenceCheck.js:181`, `CalendarScreen.jsx:449`, Contacts, Timeline,
  ClinicCard, Global Search, SymptomLog and `dataAnomalyScan.js` must all scan
  every record for correct arithmetic, reminders, backups and calendar.
- **Fix the measured repository CPU cost first:**
  `encounterRepository.getAll()` (`:674–682`) re-merges `DEFAULT_ENCOUNTER`
  and normalises kinks/activity details on every call; Home calls it 3× on
  mount plus 60 s polls. Cache the normalised snapshot **keyed by the
  `encounters` array reference** so every reassignment (load, rollback,
  `replaceAll`, mutators before `await persist()`) misses automatically —
  `persist()` is the single write chokepoint and `create/update/delete/
  unlinkContact/unlinkSession/restore/replaceAll` plus all external wholesale
  paths (backup import/restore, seedIdMigration, clearSampleData,
  resetAllData) route through it. Recompute normalisation from the rolled-back
  raw value, and keep `structuredClone` per `getAll()` because 36 call sites
  mutate returned arrays in place. Keep `persistRollbackGuard`'s 22 sites and
  exact `__persistedOk`/`__lastGood` patterns untouched; measure `getAll()`
  directly before claiming a CPU win.
- **Page only the rendered list** (Encounters first; extend to other measured
  long lists only if their own diagnostics justify it): `visible` stays the
  full filtered/sorted set; Select all / Deselect all, bulk archive/delete and
  the aria-live `"N encounters"` count use the full set. Slice `visible` to
  the current page **before** `groupConsecutive` (`:1445`) so unrendered
  months never produce empty headers. Clamp/reset the page on *every*
  `visible` change (`showArchived`, `anonymise`, sort, date filter, session
  chip, query, and late `lastTestDate`/`kinkNameById`/`protectionNameById`
  resolution). Use incremental "Show more" / "Show less" rather than
  reveal-all, so a 1,000-record expansion never reintroduces the full render
  cost; `undoDelete`/`redoDelete` and save refresh reveal restored/new
  records; deep links go through `getById` and stay unwindowed.
- **Accessibility of the new control:** real `<button>` with `aria-expanded`
  and a stable `aria-controls` id on a list wrapper that stays mounted when
  `visible.length === 0`; "Showing X of Y" live status, ≥24px target,
  keyboard focus preserved when the control disappears (focus "Show less" or
  the first newly revealed card), no positive tabindex, WCAG 1.4.12 spacing
  check, reduced-motion respected. Add `role="status"` / `aria-live="polite"`
  to the `{count} selected` bulk toolbar (`:1492`), which is currently silent
  to TalkBack when full-set selection grows past one page. New strings use
  `tr()` with inline English defaults. `a11y-gate.cjs` (Encounter marker
  "Select"), `theme-parity.cjs` (dark+CVD axe at 320/390/1280) and
  `visual-parity.cjs` (same page/screen) must stay clean.
- **Regression contracts:** `scripts/smoke-test.cjs:651–681,1804–1808,3548–3560`
  (Anonymise card, timezone probe card, add-encounter CRUD) and
  `scripts/beta-sim.cjs:308–319` assume target cards are rendered — under
  persisted `encounterDefaultSort === "oldest"` a newly saved card lands on
  the last page, so the flows must search/expand to it in the same commit.

**Batch C — Device pass (owner/adb-gated, last; L-144 applies)**
- Install `73d7aa5` from the `secure` release (SHA confirmed from the Actions
  API at run time — do not rely on a remembered prefix or the frozen
  `SHOS-artifacts/releases/` checksum); upgrade/restore round-trip with a
  private backup first.
- Drive the new "Check saved data" / "Reload app" recovery dialog
  non-destructively (unit guard currently only source-text-matches it).
- Unsampled notification timing (early-dose cancellation, individual Take
  body), human TalkBack swipe traversal, airplane-mode pass (owner-gated).
- Live checklists: `docs/DEVICE-TESTING.md`, `docs/DEVICE-PASS-27DEC.md`.

**Batch D — Owner decisions (not a code batch)**
- `docs/RELEASE-DECISIONS.md` §7 records the 9 Dec private-signing cut already
  executed, superseding §6. Remaining owner actions: Play Support account-type
  answer, counsel review, beta testers, Play Console setup (Data Safety,
  health declaration, privacy URL, closed test), enrolling the existing
  private key as Play app-signing key for the AAB (`play-aab.yml` uses a
  separate upload key).

**Batch A status (shipped 28 Dec):** Batch 0, 0b and A are implemented —
isolated diagnostics, 7 quiet-hours unit tests, reference-keyed
`EncounterRepository` normalisation cache (3 tests), and accessible 40-card
paged Encounters rendering (3 guard tests + 5 longevity behaviour checks).
`encounterNavMs` 5,621 → ~316 ms and 1,000 → 40 rendered cards on the same
fixture. On 29 Dec the same paging contract was extended to Testing (200 rows
→ 40, configurable `testingPageSize` 20/40/80/160 in Healthcare settings) and
Home's "~15 s idle render" was disproved as a case-sensitive marker timeout:
`homeRenderMs` (time to status section appearing) 15,021 ms → **23 ms** with a
real `< 5000` bound. Longevity
sim now runs 41/41 checks green.

**Closed (not in remainder):** duplicate fields / two entries for one concept,
dark+CVD two-role colour safety (15 checks / 0 failures), small icon/compact
tap targets (visual-parity 12 → 6 screens; the 6 remaining are inline text
links exempt under WCAG 2.5.8), real-device save-failure recovery, and the
28 Dec storage-safety / folder-memory / Locations / changelog batches. CI green
on `73d7aa5`.

Closed items and their evidence belong in git, `docs/audits.md` and
`audit-tracker.json`, not here.

## Source map

| Need | Source |
|---|---|
| Current work | this file + `node scripts/session-bridge.mjs pool list` |
| Detailed item descriptions | `BACKLOG.md` |
| Shipped work and why | `docs/HISTORY.md` |
| Rejected or challenged items | `docs/reviews/2026-11-17/CONSOLIDATED-BACKLOG.md` |
| Audit index | `docs/audits.md` + `audit-tracker.json` |
| Historical raw audit log | root `AUDITS.md` (historical evidence only) |
| Release decisions | `docs/RELEASE-DECISIONS.md` |
| Device checklist | `docs/DEVICE-TEST-CHECKLIST.md` + `docs/DEVICE-TESTING.md` |
| 27–28 Dec device pass | `docs/DEVICE-PASS-27DEC.md` + `audit-tracker.json` → `device_pass_27dec` |
| Beta/longevity automata | `docs/audits.md` + `scripts/beta-sim.cjs`, `visual-parity.cjs`, `static-parity.cjs`, `longevity-sim.cjs` |
| Workflow lessons for a second app | `docs/WORKFLOW-EXTRAPOLATION.md` |
| Archived handovers | `docs/archive/` |

The canonical audit home is `docs/audits.md`. The root `AUDITS.md` is retained
as historical evidence and carries its own archive notice.
