# Audits — SHOS-V2

Consolidated audit findings. Each entry: scope, finding, action/pool task.

The raw historical log remains at root `AUDITS.md`. It is evidence from the
time it was written; use `docs/HISTORY.md` and current code for status.

## Touch targets
- Scope: all modules + App.jsx + settings.
- Finding: interactive icons <20px across 12 modules, App.jsx, settings.
- Action: enlarged to 20px + padding. Shipped ff37902, 963ecae, fc75a12, 2f7eb4e. The ~100 Settings `cursor:pointer` sites without `minHeight:44` were tracked as t184 and marked done in the pool list (reconciled 27 Dec); 27 Dec also raised five tap-to-reveal info affordances to >=24px hit targets (`iconTargetSizeGuard.test.js`).

## Icon-only UI
- Scope: all src.
- Finding: only 2 icon-only elements (Contacts Star, Warning) with reasoned verdicts.
- Action: gated by iconOnlyUIAudit.test.js; no changes needed.

## Escape-to-close
- Scope: 21 modules.
- Finding: only Home/Healthcare lack useEscapeToClose; neither has role=dialog overlays. No gaps.

## Backup coverage
- Scope: 29 data repositories.
- Finding: all wired in backupService; only clearSampleData/resetAllData (utilities) absent. No gaps.

## Widget default redaction
- Scope: widgetPrivacy.js.
- Finding: defaults redacted, allowlists fail-closed. No code changes.

## Beta walkthrough + barrier label (17 Nov 2026)
- Scope: fresh install, every screen/sub-screen/form/toggle, dark + light; full report `AUDIT-2026-11-17.md`, ranked fixes `BETA-ACTION-PLAN.md`.
- Findings: update banner never dismisses (`App.jsx` sessionStorage/localStorage mismatch); ~15 icon 404s + CSP font/meta errors; repeated summary cards across Healthcare tabs; no "Restore demo data" action; transient all-zero counts in Developer tools; multiple settings dialogs stay mounted; two simultaneous "ongoing" periods allowed; pregnancy test form has no sample type while Testing does.
- Action on barrier label: SHIPPED — `canonicalProtectionNames()` folds "None"/"No condom" into one derived "No barrier method"; search + filter added; 27 tests pass, lint/build clean. Remaining findings captured in `BETA-ACTION-PLAN.md` R1–R13; owner decisions recorded in `docs/HISTORY.md` and `BACKLOG.md`.

## Meta
- All findings also logged in session bus (notices #511-#538).

## Escape-to-close (settings)
- Scope: 20 settings screens with role=dialog.
- Finding: none use useEscapeToClose.
- Action: extracted to pool (t185).
## Touch targets (settings)
- Scope: settings screens.
- Finding: ~100 cursor:pointer sites without minHeight:44.
- Action: t186 marked done in pool list (reconciled 27 Dec); see the touch-target note above.
## Dark-mode accent resolution
- Scope: modules.
- Finding: Home active-session border uses ACCENTS.encounters in dark mode without resolveDarkAccent.
- Action: extracted to pool (t187).
## Modal overlays (role=dialog)
- Scope: modules.
- Finding: many fixed overlays lack role=dialog (e.g., Medication 14 fixed/8 dialog, Contacts 9/3). Not all fixed overlays are modals; needs manual review.
- Action: extracted to pool (t192 finding).
## ARIA labels (settings)
- Scope: settings screens.
- Finding: role=button elements without aria-label all have visible text. No gaps.
## Quick audits (batch)
- Dark-mode accent: only Home active-session border uses ACCENTS.encounters without resolveDarkAccent (line 958). Action: t187.
- Modal overlays: many fixed overlays lack role=dialog (Medication 14/8, Contacts 9/3). Needs manual review. Action: t192 finding.
- Escape-to-close: modules complete (only Home/Healthcare lack, no dialogs); settings 20 screens with dialogs lack it. Action: t185.
- ARIA labels: settings role=button elements without aria-label all have visible text. No gaps.
## Medium audits
- Orphan reference coverage: 17/17 pass.
- Backup preference/migrations/seed-import: 36/36 pass.
- Icon-only UI audit: 5/5 pass.
## Large audits
- Widget privacy: 22/22 pass.
- Seed id collision/routing: 57/57 pass.
- Disclosure copy guard: 9/9 pass.
- Widget visibility restored: 9/9 pass.
## Large audits (remaining)
- i18n: Settings module has 0 t()/tr() calls; adoption uneven. Action: t193.
- Smoke test: 32 flows; CRUD gaps for encounter, testing, clinic visit, medication. Action: t194.
- Native/device validation: requires CI build-apk + real device; not runnable locally.
- Accessibility contrast/live regions: manual audit pending.
## Remaining audits
- Accessibility contrast/live regions: manual audit pending. Action: t195.
- Native/device validation: CI build-apk + real device. Action: t196.
## Manual audits (28 Oct 2026)
- Bubble/chip height regression: fixed (removed accidental minHeight:44 from chips/bubbles, t197).
- PrEP coverage calculation: fixed (encounter form passed DoxyPEP logs where PrEP logs were meant; brand/genus detection widened). Recheck on device with Descovy/Truvada (t199, t205).
- Streak spacing regression: fixed. Root cause was minHeight:44 on the 11px AdherencePill info icon, which stretched the streak row; tap target is now padding:16/margin:-16 with the row height unchanged (t200, t206).
- Session workflow: attendee list now stores on the Session and per-activity role cards split Top/Bottom for fisting; still needs a manual pass (t201-t204, t207, t208).
- Live Session widget: manual device test required (t174).
- Vaccine smoke flow: retired from CI; manual check required (t173).

## Design audit queue (next pass, flagged 3 Dec 2026)
- **Contacts header icon spacing is uneven.** Live measurement on a 1080px-wide
  phone (build b5b0464): icon centres Search 573 / Download 644 / Profile 738 /
  Settings 853 / QuickExit 974 → gaps 71 / 94 / 116 / 121 px. The Search+Download
  boxes overlap (~41px) while Settings→QuickExit is wide. Cause: `ModuleBanner`'s
  Search and the Contacts `extras` use `margin:-8` on all sides (24px effective
  footprint), while Profile/Settings use `margin:"-8px 0"` (40px footprint), and
  QuickExit has its own 44px target — so per-icon effective widths differ and the
  flex `gap` cannot even them. Fix at the next design audit: normalise horizontal
  margins across the five action icons (and re-check `actionsGap` now Select has
  left the banner) without dropping QuickExit's 44px target. **Fixed 4 Dec 2026
  (owner-approved):** Profile and Settings now use `margin:"-8px"` and QuickExit
  `margin:"-10px"` on all sides, giving all five icons a 24px visual footprint
  while keeping the 44px touch target. The Select control was also resized from
  a 44px-tall button to the same compact pill as Filter. Guarded in
  `moduleBannerGuard.test.js`.

## Widget design audit — 3 Dec 2026
Baseline: build b5b0464 on a 1080x2400 phone in portrait. Page 4 = owner-resized
mixed-size layout; pages 5/6 = original picker sizes. Captures at Full (41-43),
Redacted (35-37) and Off (38-40), private copies under `SHOS-artifacts`. Owner
decided: fix root causes, "No cycle data" copy, widget respects the menstrual
tracking toggle, and include the clipping fix in this pass.

**Fixed**
- Cycle tile's stale "Tracking - Menstrual": it was a phase-derived Redacted line
  left on screen because `cycleWidgetSync.js` skipped the bridge call with no
  usable cycle day; the Java Redacted branch also never cleared it. The pusher now
  always pushes one update; with tracking off or no data it sends day:0 and no
  phase/date/flow. Full renders "Menstrual Cycle / No cycle data", Redacted
  "Tracking - no data", Off blanks. Flipping the tracking toggle re-pushes widgets.
  Guarded by `cycleWidgetEmptyState.test.js`; BACKLOG 119b supersedes the old
  "working as designed" verdict.
- Redacted title clipping: `WidgetTextFit` accepted a wrap when the longest word
  fitted, without counting the lines the full string needed. In a `maxLines=2`
  title, "Antibiotics - no window" clipped to "Antibiotics - no" and "Clinic card
  -" lost its value. The fitter now measures a greedy space-only wrap and keeps
  stepping down until the whole string fits in the declared lines; the decision
  log reports `WRAPS lines=N`. Guarded in `widgetTextFitMaxLinesGuard.test.js`.

**Checked, no change needed**
- Truncation guard: 18 `fit()` call sites, both `maxLines` and `maxSp` asserted
  against each layout (`widgetTextFitMaxLinesGuard.test.js`). CLAUDE.md's stale
  "19" corrected.
- Width-based field dropping on narrow tiles is documented design (DoxyPEP and
  Clinic Card providers), not accidental truncation. The shorter text on the
  resized page 4 is this, not a render fault.
- Light/dark variants already exist: light teal in `values/colors.xml`, dark green
  in `values-night/colors.xml`, AA contrast checked in `widgetPaletteGuard.test.js`.
  The dark tiles on device mean night resources are active, not that a light
  variant is missing.
- Colour-blind friendliness: status is carried by words ("Active", "EXPIRED",
  "Take within 72h", "DUE", "Overdue", "Soon", "None") alongside colour; no
  colour-only status found.
- Spacing / vertical budget and resize bounds are already guarded
  (`widgetVerticalBudgetGuard.test.js`, `widgetPaletteGuard.test.js`).

**Deferred (owner-agreed, separate passes)**
- Re-render widgets when the system theme changes mid-session. **Owner decision
  8 Dec:** accept that widgets keep their old colours until the app is opened
  or the widget is re-added. `uiMode` is declared in MainActivity's
  `configChanges` but there is no `onConfigurationChanged`, and manifest
  receivers cannot get `ACTION_CONFIGURATION_CHANGED`; all providers use
  `updatePeriodMillis="0"`, so there is no periodic push to exploit. Pushed
  colours would need a new bridge action and device proof.
- The green ring arc stays green in every state; changing it needs separate
  ProgressBars, not a tint.
- 9sp legibility floor on ring/countdown fields is an intentional format trade.
- General spacing pass, including the Contacts header item above.
- The unused "Tracking - Menstrual" tile: owner is XY male with no menstrual
  data, so a title-only tile is correct; remove from the home screen if unwanted.
- Device re-check done on build 6786cbd (private screenshots under
  `SHOS-artifacts/visual-qa/build-6786cbd`): 18 SHOS widgets preserved across the
  in-place install; Full shows "Menstrual Cycle / No cycle data"; Redacted shows
  "Tracking - no data" and an unclipped "Clinic card - nothing due"; all three
  tiers restored to Full afterwards with every field back and no blanks.
  Rotation was left untouched (accelerometer_rotation=1, user_rotation=0).

## Device pass — 3 Dec 2026 (remaining items)
Private screenshots: `SHOS-artifacts/visual-qa/device-pass-3dec`. Phone stayed in
portrait; `accelerometer_rotation=1`, `user_rotation=0` throughout, including
after a reboot. 18 SHOS widgets placed before and after.

**Passed**
- **Resize by hand via adb:** a long press (`input swipe x y x y 1200`) selects a
  widget and shows resize handles; dragging the right handle narrowed the DoxyPEP
  tile from 472px to 300px, and dragging back restored it. All fields reflowed —
  no clipping, no blanks — which exercises `onAppWidgetOptionsChanged`.
- **UK postcode lookup:** with Address lookup on, typing `SW1A 1AA` in a new
  contact's Address field resolved to "SW1A 1AA, City of Westminster, Greater
  London, England, United Kingdom" with OSM attribution. The form was closed
  without saving.
- **Widget tap deep-link, warm app:** tapping the DoxyPEP tile opened the
  Medication dashboard. Tapping another data tile opened the Medication module.
- **Privacy settings:** no account/server/cloud; Disclosure = Detailed (owner's
  choice, not the widget tier), Anonymise off, App Lock off, Revert PIN set,
  Allow screenshots on (owner's deliberate choice). Settings → Data & network
  confirms the problem-report endpoint is blank and both other outbound paths
  are disclosed to the user.

**Findings needing owner decision (not fixed here)**
- **Widgets show Full data after reboot before the app is opened.** After an adb
  reboot and launcher restore, the tiles were full (medication names, test date,
  countdown) — contrary to `WidgetBootReceiver`'s stated guarantee that rendered
  pixels are blanked at `LOCKED_BOOT_COMPLETED` until the next app-driven update.
  No SHOS process was running at the time. Candidate causes: the reboot receiver
  is racing the launcher's restore, or a launcher-driven
  `onAppWidgetOptionsChanged` re-renders from the encrypted store after the
  blanking pass. **Fixed 3 Dec 2026:** `WidgetPrefs` now carries a `boot_blank`
  latch, set by `WidgetBootReceiver` at boot (and on Off) and cleared only by a
  real Full/Redacted bridge update. Every data provider renders its own layout
  with `widget_root` set to `GONE` while the latch is set, so launcher re-renders
  cannot republish stored data. The shared "Open SHOS to load" text belongs to
  the separate `prefs == null` fail-closed path, not to the latch. Guarded in
  `widgetBootBlank.test.js`.
  **Device re-check 4 Dec found the latch alone insufficient:** after a real
  reboot the widgets still showed Full-tier data. The launcher restores its
  cached RemoteViews after the boot broadcast, overwriting the single blank.
  `WidgetBootReceiver` now re-blanks at 3s and 15s after each boot broadcast,
  so the later passes outlast that restore. **Device re-check 4 Dec, twice, with
  and without MIUI Autostart enabled: Full-tier data was still visible after
  reboot with no SHOS process running.** The receiver/latch/delayed-pass
  approach does not deliver the documented guarantee on this Xiaomi device.
  **Owner decision 4 Dec: publish with this as a known limitation** rather than
  attempt a third mechanism before release. Revisit with a provider-side
  boot-time comparison after release; see notice #759.
- **A stale custom-scheme launch URL can replay on cold start.** After one
  `com.shos.app://...` URI was delivered, later cold starts and a Quick Add
  widget tap landed on that earlier screen instead of the tapped widget's target
  (Add Contact opened Healthcare → Testing). `App.jsx` calls
  `CapacitorApp.getLaunchUrl()` on every mount; the returned URL appears not to
  clear. Warm widget taps routed correctly. **Fixed 3 Dec 2026 after the owner
  approved:** `App.jsx` now consumes `getLaunchUrl()` once per process via
  `routeLaunchUrl`, so an old URL cannot be replayed; `appUrlOpen` still fires for
  every live tap, including repeated taps of the same Quick Add widget. Guarded
  in `widgetDeepLinkWiring.test.js`; device re-check after the next APK is owed.
- **Android auto-backup includes all shared preferences.** `AndroidManifest.xml`
  has `allowBackup="true"` and `backup_rules.xml` includes
  `domain="sharedpref" path="."`, which covers the widget's
  `EncryptedSharedPreferences` (Full-tier health data). This conflicts with the
  "no cloud" claim unless the owner has deliberately opted into device backup.
  **Owner decision 3 Dec 2026: keep the current backup rules as they are.** No
  code change.

## Pre-publish static audit — 4 Dec 2026

Two high notification bugs, owner-approved for this release:
- Overdue vaccination reminders had no `shouldAnnounceDue` guard, so the 60s
  poll re-armed a `now+3s` notification continuously. `vaccinationReminderSync.js`
  now uses the same once-per-process signature guard as meds and refill.
- Testing, clinic-visit and vaccination snoozes were overwritten by the next
  sync, because only the banner's due-state read honoured them. Each sync now
  returns early while its snooze alarm owns the notification id. Guarded in
  `notificationSnoozeAndOnceGuard.test.js`.

## Post-release hardening — 8 Dec 2026 (owner-approved)

- Public truthfulness: removed the false reboot-blanking line from
  `public/changelog.json`; the privacy-policy headline now qualifies the
  existing-calendar sync path; the Contact section uses email for policy
  questions, bugs, problems and feature requests with a warning against
  health details in public issues; `public/share.html` now loads a locally
  vendored `html2canvas` (MIT licence in `public/vendor/`), so Save-as-PNG
  makes no outbound request.
- Time meaning: new dose logs and encounters capture `tzOffsetMinutes` at
  write time; `realTimestampFromStored` uses it when present, so DoxyPEP's
  72 hours stays real elapsed time across travel/DST. Old records fall back
  to the current zone. Zone-pinned tests in `dateInputHelpers.test.js`.
  Backdated edits still use the offset at edit time (documented limitation).
- Notification honesty: the OS/in-app action labelled "Cancel" was really
  "skip until tomorrow"; both now say "Skip today".
- Storage integrity: `secureSet` returns `{ok,backend}` and the vault-meta
  migration verifies a read-back before deleting the legacy slot. The old
  fallback wrote to the very same key it deleted (`PREFIX + vault_key_slots`
  === `shos_vault_key_slots`); it now uses a distinct fallback slot and never
  deletes on the fallback path. Guarded in `secureStorageAdapter.test.js`.
- Backup verification now checks every array collection by storage key,
  count and incoming IDs (not just two counts), with a coverage guard and a
  refused-write test in `backupService.test.js`.
- `public/version.json` is stamped by both publish workflows at build time, so
  the committed snapshot is inherently one commit behind; it is CI-owned and
  not a release gate. The release tag and CI run remain the source of truth.
- Copy caveats: the test-notification note now says it also bypasses the All
  notifications switch, and the pause description states that the safety
  check-in is exempt. The "resumes on its own" sentence stays — pause is
  time-based and all syncs re-run on the 60s poll.
- Testing list: `isRecentTest` accepts an optional precomputed rank map, built
  once per module and shared by the landing list and sibling detail screen.
  The old filter+sort-per-row work is gone; labels and ordering are unchanged.

Cut after challenge: Contacts duplicate-scan gating (would hide the only way
to open the panel), Encounters attendee map, and the widget/design pass (theme
re-render, ring arc, 9sp floor, general spacing).

## Release authenticity — 8 Dec 2026 (superseded 9 Dec)

- **SUPERSEDED:** the 8 Dec position was to keep the committed debug signing
  key per `docs/RELEASE-DECISIONS.md` §6. On 9 Dec the owner executed the
  private-signing hard cut recorded in `docs/RELEASE-DECISIONS.md` §7:
  `com.shos.secure`, a private keystore outside the repo, and the `secure`
  release publishing `SHOS-secure.apk` + checksum. Read §7 for current state.
- `build-apk.yml` now publishes `SHOS.apk.sha256` beside the APK and includes
  a verification instruction in the release notes. This proves the downloaded
  file matches the CI build for the named commit; it does not prove the
  builder's identity while the public debug key is in use.
- Manual `workflow_dispatch` bisect builds still skip `verify:fast` and can
  overwrite `latest`; the workflow comment says they must not, but no code
  enforces it. Deferred with the signing decision.
- **Owner decision 8 Dec:** accept the checksum as integrity-only for the
  alpha (byte-for-byte file match, not publisher identity). Explain it as a
  fingerprint on the parcel, not a proof of who sent it. Private signing and
  attestation remain a hard-cut decision because changing signer mid-beta
  would strand installed copies. Android's own backup of app data is
  disclosed in the privacy policy; owner chose accuracy over removing it.

## Native widget accessibility — 8 Dec 2026

Static audit + challenge approved four guard-neutral fixes:
- Corrected the false light-ring contrast claim in `values/colors.xml`
  (`#A0D0C8` on `#E3F1F0` is ~1.47:1, not 3.27:1). It is now documented as a
  deliberate recessive track; the dark track is 3.48:1 and status words carry
  meaning, so the track is never the sole signal.
- Clinic Card no longer hangs the Maps action on an empty TextView: the row is
  `GONE` when the rendered location text is empty, and otherwise gets a static
  privacy-safe content description ("Open clinic location in Maps").
- Cycle flow field now wraps to 2 lines with `ellipsize="end"` (XML only; no new
  `fit()` call, so the exact 18 call-site guard is untouched).
- The three Quick Add roots now have static TalkBack labels ("Add contact",
  "Log encounter", "Log medication").

Beta slice approved 8 Dec after challenge: one trusted tester, one non-Xiaomi
notched phone, demo data only, ~20–30 minutes. The only unclosed human-eye
checks are a real TalkBack walk (Home → Contacts → Healthcare with a due banner)
and notch/max-font reminder-strip/sticky-header bleed. Reuse
`docs/DEVICE-TEST-CHECKLIST.md`, not a new checklist. Distribution and tester
identity are the owner's decision; the private brief lives outside the repo in
`SHOS-artifacts`. Sanitised findings go to `AUDITS.md` / `audit-tracker.json`.

Device TalkBack pass 8 Dec on build 149f244: TalkBack was enabled alongside
the existing accessibility services, the app opened, and focus gestures were
injected. The green focus outline stayed on the screen edge rather than moving
to individual controls, so per-item announcements could not be judged with adb
gestures — this is inconclusive, not a pass. Original accessibility services
were restored exactly; rotation untouched by this pass. A manual TalkBack
session with real swipes is still needed for a verdict.

Automated adb pass on the same build: versionCode 2 / versionName 0.2.0,
18 widgets preserved, published SHA-256 matched the downloaded APK, Contacts
with a due banner showed no header/search overlap and Filter/Select at the
same height, Quick Add widget roots exposed "Add contact" / "Log encounter"
content descriptions, and tapping Add Contact opened the Add contact form.
Original accessibility services were restored; rotation left as the owner had
it. Private screenshots in `SHOS-artifacts/visual-qa/auto-pass-8dec/`.

Deferred with owner: stateful labels on the eight data widgets (would need
per-branch restatement because RemoteViews recycles), darkening the light ring
track, 44dp Maps re-layout, 11sp/12sp floor arbitration, live announcements
(RemoteViews has no announce verb), and a native a11y source guard. Existing
settled decisions (9sp autosize floor, green arc, theme re-render, reboot
limitation) remain closed.

Deferred until after release (owner agreed): pause "resumes on its own" copy
and re-arming, test-notification master-switch wording, safety-check-in bypass
wording, Contacts duplicate O(n²) scan, Testing `isRecentTest` O(n² log n) sort,
Encounters linear attendee-name lookup, day-boundary clock samples, dynamic
a11y, TalkBack, long-list thresholds, real OS notification timing, FHIR import
round-trip, date edges (31st/DST). Private evidence:
`SHOS-artifacts/browser-audit-3dec/`.

## 27 Dec 2026 — pre-human beta simulator + cross-module parity

Three local demo-data-only automata, all runnable on demand against a
production `vite preview` build (no cloud service, no external AI sees data):

1. `scripts/beta-sim.cjs` — five personas (P1 Privacy & safety, P2 New /
   returning owner, P3 Daily adherence manager, P4 Social / encounter logger,
   P5 Clinic / healthcare follower), 22 checks over realistic multi-step
   journeys, expected vs actual DOM, axe-core run per persona, page-error
   capture, findings in the §5.7 **works / polish / edge cases** format.
2. `scripts/visual-parity.cjs` — direct cross-module comparison of 23 screens
   (5 top-level modules + all 18 discovered Settings sub-screens): title-bar
   shortcut icon position/size/padding/hit-height/colour, per-screen h1
   presence, unlabelled controls, sub-24px targets, positive tabindex,
   duplicate ids, live regions, WCAG 1.4.12 text-spacing override overflow and
   clipping, horizontal overflow, axe-core, and a screen-reader label sample
   (TalkBack phrasing proxy).
3. `scripts/static-parity.cjs` — CPU-only source comparison of header icon
   props, local button/form helper duplication, tight fixed line-heights,
   tone/comfort sweep over `en.json`, and named secondary-screen coverage.

Run with `npm run build`, then `npx vite preview --port 5183` in one terminal
and `npm run beta:sim` / `npm run beta:parity` / `npm run beta:static` in
another (or `SMOKE_TEST_URL=<url>` to target another preview). Private reports:
`SHOS-artifacts/beta-sim/` (outside the public repo). All run on demo data
only; the `beta_walkthrough` axis in `audit-tracker.json` records coverage.

**Shipped from these findings:**
- `StatsScreen`: two user-facing `<select>` filters had no accessible name
  (`select-name`, 2 critical axe nodes); now `aria-label="Date range"` and
  `"Group stats by"`.
- `PrivacyScreen`: the Anonymise-off "Also hide kinks & physical attributes"
  card used `opacity: 0.5`, putting its explanatory text at 3.24:1 and 2.18:1;
  opacity removed, disabled semantics unchanged (`tabIndex=-1`, no handler).
- `SHOS_Home_Prototype`: muted (locked/nothing-due) Quick Add buttons used
  `opacity: 0.55` over `textDisabled`, putting *tappable* controls at 2.18:1;
  now dashed neutral border + legible `textSecondary`.
- `ModuleBanner` Search + Contacts' Import/Profile/Settings banner icons used
  8px padding (40px hit targets) beside `QuickExitButton`'s 44px target and
  Home's 44px Settings icon; all title-bar shortcut icons now use a 44px
  target (24px glyph + 10px padding, negative margin preserves banner height),
  and Contacts' icon colour uses `BANNER_TEXT`.

**Final measured state:** 5 personas / 22 checks / 0 failed / 0 page errors /
0 axe violations; 23 screens / 0 axe violations / 0 horizontal overflow /
0 clipped labels under the 1.4.12 spacing override / 0 unlabelled interactive
controls / 0 positive-tabindex / 0 duplicate-id / uniform 44px header icon
targets.

**Remaining measured gaps (not yet changed):** 23 sub-24px target outliers,
chiefly global banner text actions (`Export backup` 56×23, `Refresh page`
58×23, `Clear the demo data` 95×15, `Keep it for now` 86×15), Settings
sub-screen `Back` chevrons (22×22), Contacts' favourite star (21×21), and
module-banner `Select` chips (~39×16). `static-parity` also reports local
`SectionCard` (6 modules), `ReadRow`/`TextField` (10), `SelectField` (8),
`DateTimeField` (3) definitions, tight fixed line-heights in 5 modules,
one "legacy availability" help string, one `vaginalHealth.urgent` tone item,
and 13 secondary screens with no named smoke/beta check. These are recorded,
not silently accepted as clean. TalkBack speech and subjective visual comfort
still require a human pass; the label sample and spacing/layout probes are
proxies only.

### 27 Dec 2026 — longevity simulator (honest v1)

`scripts/longevity-sim.cjs` (`npm run beta:longevity`, out-of-band, not on
every push) applies the challenged v1 scope. Synthetic fixtures are built in
Node from the repositories' own literal `DEFAULT_*` shapes via `@babel/parser`
and injected through the **real** Settings → Backup & Export → Replace All
file-input flow (no `src/` test hooks). Synthetic IDs use repository-native
numbers ≥ 5001, above `LEGACY_SEED_ID_MAP`, so they never collide with seed
IDs. `isDemoData()` classifies them as real user data, so fixtures and reports
stay private in `SHOS-artifacts/longevity/` and every scenario uses a fresh
BrowserContext. `page.clock.install()` + `setSystemTime()` drives time jumps
without `runFor` timer storms or tripping `cryptoService`'s 8 s IDB timeout;
all fixture dates are anchored to the target jump time, never Node's wall
clock.

- **V1-A — 24-month volume / round-trip / ID integrity:** 4 medications,
  50 contacts, 1,000 encounters, 2,000 dose logs, 200 tests over 730 days.
  Exact collection counts and encounter ID sets survive export/import; creating
  one encounter through the UI produces `encounter_6001`, continuing above the
  imported range with no legacy seed ID. Diagnostics on this 4 GB box:
  1,000 unpaginated encounter cards, ~16–17 s Home mount, ~4.8 s Encounter nav,
  ~2.8–4.8 s backup export (1.92 MB), 1.56 M localStorage chars, 0 page errors.
- **V1-B — near-quota / rollback / expired-Trash byte leak:** 12 tests with
  ~2.6 MB base64 attachments → ~3.95 M localStorage chars of ciphertext;
  6 expired Trash entries (~240 KB of payload) hidden from the Trash UI and
  backup JSON. A second ~6 MB Replace All exhausts quota and **rolls back
  cleanly** to the pre-restore 12 tests with a visible "Import failed" status
  (no silent partial corruption, no page errors; the storage quota alert did
  not fire on this rollback path). Expired-Trash bytes persist on disk while
  hidden — `purgeExpired()` has no caller, so hidden Trash is a real slow
  storage leak.
- **V1-C — same-timezone clock jump (UK spring DST, 29 Mar 2027):**
  `setSystemTime` + reload + `visibilitychange` + one `runFor(60_000)`.
  60 historical dose logs survive, expired Trash hides at the 30-day cutoff,
  bytes are not reclaimed, 0 page errors. Deliberately labelled
  *same-timezone clock jump*, not a timezone-traveller test.

**Non-claims:** browser-only. This does not verify Android OS alarm
scheduling, Doze, Keystore / Data Key disposal on relock, widgets,
FLAG_SECURE, real notification delivery, or TalkBack. Multi-timezone context
transfer (via plaintext backup re-import) and App Lock/quiet-hours cycles are
deferred to v2; the browser timing figures are diagnostics, not CI thresholds.

### 28 Dec 2026 — storage safety, owner-reported fixes, beta v2

**Storage safety / no lost writes** (owner priority: "I don't want to lose
records after a certain size"): a failed `localStorage` save (quota reached)
previously left the repository's in-memory array mutated, so the screen showed
a record that was never written to disk — a known gap noted in
`storageAdapter.js` since 10 Sep. Fixed centrally: `storageAdapter` now keeps
the last successfully loaded/saved value per key (`getLastGoodValue`), and all
22 repository `persist()` functions roll their in-memory collection back when
`save()` returns false. `persistRollbackGuard.test.js` pins all 22 sites and
proves a quota-failed `create()` leaves no phantom contact. Hidden expired
Trash is now reclaimed on `TrashScreen` mount via `purgeExpired()` (previously
dead code); longevity V1-B measured 3,953,048 → 3,620,020 chars after opening
Trash. A near-quota warning (`getStorageHeadroom`, 75% warn / 90% critical
against a conservative 5 MB budget) now appears in Backup & Export and Trash.

**Owner-reported fixes:**
- Chosen export folder was saved as `lastExportFolder` but never read, so
  Android re-requested folder access on every export. `fileExportHelper.js`
  now writes to the remembered folder first and only re-picks if its persisted
  permission has lapsed (`exportFolderMemoryGuard.test.js`).
- Location types appeared twice (`"🚗 His Car"` from `LOCATION_TYPE_OPTIONS`
  and `"His Car"` from the editable option list). `canonicalLocationType()`
  maps the eight legacy emoji-tagged values to their plain equivalents at the
  shared directory boundary; `LocationEditor` offers one canonical list and
  saves plain values; `LocationsScreen` adds an **Untyped** filter chip
  (`locationTypeParityGuard.test.js`).
- Dark-mode Save / "+ Add" buttons were white text on `T.textPrimary` =
  **1.12:1** (invisible). `resolvePrimaryActionFill()` uses the green
  healthcare light `#09582E` (8.58:1 with white) and dark `#0E8144`
  (4.95:1 with white); pinned in `buttonContrastGuard.test.js`.
- Small tap targets: all 29 remaining Back chevrons raised to 44px, global
  banner and demo-banner actions to ≥28px, Resources edit pencils and compact
  chips to ≥24px, Contacts favourite star to 26px
  (`smallTapTargetsGuard.test.js`). `scripts/visual-parity.cjs` outlier screens
  fell from **23 → 12** (most remaining are inline text links exempt under
  WCAG 2.5.8, plus a few 18–20px icon controls).

**Beta v2:** `scripts/longevity-sim.cjs` now has 5 scenarios / 30 checks / 0
failures (added V2-A double-merge idempotency and V2-B multi-timezone via
plaintext backup re-import from `Europe/London` to `America/New_York`, proving
fake-UTC stored dates survive). `scripts/theme-parity.cjs`
(`npm run beta:theme`) enables Dark mode + the CVD-safe palette through the
real Settings UI and runs axe on 5 modules: **5 screens showed measured
colour-contrast failures** (the next bounded batch):
- `#0E8144` used as small text on dark surfaces: 3.43:1 (Home) and 3.77:1
  (Healthcare) — dark-resolved accent brightened for strokes being used as text.
- White text on `#89898C`: 3.48:1 (Contacts 9px badge).
- White text on `#D370C7`: 3.03:1 (Encounter active nav / pink pill).
- White text on `#5B85F5`: 3.43:1 (Medication selection/action buttons).
- `#926100` amber text on `#2B251E`: 2.83:1 (Encounter warning chip).

These are recorded as **browser-only** findings; no device identifiers or
personal records appear in this file.

### 28 Dec 2026 (second pass) — Filter & Sort, two-role colour safety, changelog

- **Global Search Filter & Sort menu:** permanently visible kink chip row
  replaced by a shopping-style **Filter & Sort** button + collapsible sheet
  (`src/calculations/globalSearchFilters.js` owns pure rules). Menu covers
  Sort (Most recent / A–Z / Oldest first), Record types, Date presets +
  From/To, Kinks, People, and Age bands; Anonymise hides the kink/person/age
  vocabularies. Guarded by `globalSearchFilters.test.js` and updated
  `globalSearchKinkGuard.test.js`.
- **Two-role colour safety (dark + CVD):** the five measured dark+CVD
  contrast failures were root-caused to brightened dark-stroke accents being
  reused as small text on dark surfaces or as filled buttons with white text.
  `designTokens.js` now separates `DARK_TEXT_SAFE` (lighter, for text/icons on
  dark) from `WHITE_TEXT_FILL_SAFE` (darker, for white-text fills); DEMO
  badges use `T.demoBadgeBg` across 7 modules. `colourRoleGuard.test.js`
  pins both tables >=4.5:1 and forbids the old white-on-`textDisabled` badge.
  `scripts/theme-parity.cjs` now sweeps 5 modules + 7 Settings sub-screens
  with axe AND explicit visible-text/link/button contrast probes: **15 checks,
  0 failures, 0 page errors**.
- **Plain-English changelog:** `src/calculations/changelog.js` powers
  Settings → About → "What's new in 0.3.0" (first 4 items, expand to all 7),
  mirrored into `public/changelog.json` for the web/share page; pinned by
  `changelogGuard.test.js`.
- **28 Dec CI forward fix:** `styleColourGuard.test.js` caught two raw hex
  literals in `SHOS_GlobalSearch_Prototype.jsx` (the dark filter-count teal
  `#8FE3D3` and white on the filled filter Apply button). Moved the teal into
  `DARK_TEXT_SAFE.home` and used `DARK.text` for white; guard green again.

### 28 Dec (third pass) — duplicate fields / two entries for one concept

Owner clarification: "redundancy" meant duplicate fields and two entries for
the same concept (not backup copies). A read-only sweep across `SEED_LISTS`,
`DEFAULT_*` schemas, forms, Settings and Global Search found four genuine
duplicates worth removing at low risk, plus a set of consciously justified
splits left alone:

- **Global Search Date filter (`globalSearchFilters.js`, `SHOS_GlobalSearch_Prototype.jsx`):**
  presets and From/To were two active date filters that could silently disagree
  (choosing a preset cleared From/To, but typing From/To left the preset cutoff
  applied while no preset chip looked selected, and `activeFilterCount` counted
  both). `patchDateFilter()` makes them mutually exclusive views of one Date
  concept; active filter count now counts Date once. Guarded by
  `globalSearchFilters.test.js`.
- **`sampleType` seed list (`customOptionListsRepository.js`):** removed
  `"Mouth swab"` as a duplicate of `"Throat swab"` (same pharyngeal specimen;
  `"Mouth swab"` had zero references elsewhere in `src/`). One-time
  `runOptionListDedupeMigration()` (wired in `App.jsx` after unlock) rewrites
  frozen stored list values and any `shos_tests` records' `sampleType` arrays
  without stamping `isSeed: false`; idempotent and guarded by
  `optionListDedupeGuard.test.js`.
- **Dead `injectionSite` option list:** editable in Manage lists but never read
  by any form (the Vaccinations dose editor uses a free-text injection-site
  field and `optionListUsage.js` pointed at a field `DEFAULT_VACCINATION` does
  not have). Removed from `SEED_LISTS`, labels, icons, `SOURCES`, and stored
  lists via the same migration.
- **Duplicate dose-reminders switch:** `doseRemindersEnabled` had two
  user-editable ON/OFF switches (Medication settings and Settings →
  Notifications). Kept the single canonical control in the unified
  Notifications screen; Medication settings now says where it lives and keeps
  only the medication-specific snooze/timing options.
- **Adjacent real defect found while updating the canonical-location guard:**
  `LocationEditor`'s `<select>` still bound `form.type`, so an existing record
  with a legacy emoji-tagged type had no matching `<option>` after
  canonicalisation and rendered blank. It now binds `currentType`
  (`canonicalLocationType(form.type)`).
- **Guard alignment (8 CI unit-test failures on `f218e92`):** source-level
  guards that asserted the pre-Filter-&-Sort state shape
  (`searchBackNavigationWiring`, `globalSearchLoadingState`), the raw 13px
  button font size (`fontSizeTokenGuard`), the pre-two-role banner/amber tokens
  (`moduleBannerGuard`, `colourContrastTokenGuard`), and the old emoji-tagged
  location picker expression (`locationDirectoryGuard`) were updated to assert
  the shipped behaviour rather than weakened.

### 28 Dec (fourth pass) — real-device save-failure recovery + tap targets

**Owner report (real device):** "Log all daily meds" produced
"Your last change may not have saved" with low-storage advice despite a small
personal dataset; after tapping individual meds and navigating Dashboard ↔
Medication, Registry/Log/Inventory appeared blank. Error log showed
`unhandledrejection: Failed to execute 'structuredClone' on 'Window':
PointerEvent object could not be cloned` roughly ten times at once and
`storage-save-failed: Converting circular structure to JSON ... Window`.

- **Root cause:** a DOM/React event object reached `JSON.stringify(value)` in
  `storageAdapter.save()`. That threw a circular-structure error (NOT quota),
  dispatched the generic `shos:storage-save-failed` banner whose copy always
  blamed low storage, and triggered `persist()` rollback to `lastGoodValues` —
  leaving the in-memory collections blank in that session.
- **Fix (`storageAdapter.js`):** `safeJsonStringify()` strips DOM Events,
  `window`/`document`, nodes and ancestor cycles before encrypting, logging the
  key and field names; the real serialisable value is stored as `lastGoodValues`
  so rollback can never reintroduce the junk field. Save-failure events now
  carry `cause` (`quota`/`locked`/`unreadable`/`other`) and the key name.
  `getStorageDiagnostics()` gives a read-only per-collection on-disk snapshot.
- **Honest banner (`App.jsx`):** shows the real error message and names the key;
  only blames storage space when `cause === "quota"`; offers **Check saved data**
  (read-only diagnostics with a clear verdict) and **Reload app** (non-destructive
  re-read from disk). No automatic delete or blind re-write.
- **Truthful dose confirmations:** `LogRepository.createWithStatus()` reports
  whether `persist()` succeeded; Home and Medication Dashboard bulk/individual
  dose logging now say "Saved N" or "NOT saved: … — log again if missing", and
  never show an Undo toast for an unsaved dose.
- **Error log dedupe (`errorLogRepository.js`, `main.jsx`):** identical
  source+message within 5 seconds collapses into one entry with `repeatCount`,
  so a failing loop produces one actionable line instead of ten; `main.jsx`
  formats non-Error rejection reasons instead of `"[object Object]"`.
- **Guarded by `src/storage/saveFailureRecoveryGuard.test.js` (4).**
  CI forward fix: the recovery dialog's three `fontSize: 13` literals were
  replaced with `TYPE.control.fontSize` to satisfy `fontSizeTokenGuard`.

**Small tap-target sweep:** `scripts/visual-parity.cjs` outliers fell from
12 screens / 73 targets to 6 screens / 15 targets. Raised to >=24px with
compensating negative margins (no visual layout rewrite): Contacts status dots
and contact-method badges, all banner Select toggles, Encounters' PrEP note
dismiss, Medication Log tab / Mark as requested, Stats info dots, Design
swatches / Customise links, Calendar chevrons / Filter, and info affordances.
The 6 remaining screens are inline text links exempt under WCAG 2.5.8. Guarded
by `smallTapTargetsGuard.test.js` (4).

### 28 Dec (fifth pass) — long-list work, measurement isolation, quiet hours

**Isolated baseline (before):** `scripts/longevity-sim.cjs` V1-A previously
confounded Home mount with unmounting 1,000 rendered EncounterCards and
`dismissPrompts`. Split into independent timers (`skipDismiss` + park on a
different bottom-nav tab), with `dismissPrompts` always outside the clock,
plus `homeDomNodes`, `homeClickActionabilityMs` and `homeRenderMs`
diagnostics. A direct `vite-node` benchmark measured `EncounterRepository.getAll()`
at ~19 ms warm on 1,000 records. A CPU profile showed Home's ~15 s is mostly
idle/off-main-thread time, NOT repository CPU or DOM rendering (Home renders
264 DOM nodes / 1,241 characters), so paging Encounters alone was never going
to fix Home mount — recorded as a separate, still-open investigation.

- **Repository normalisation cache (`encounterRepository.js`):** defensive
  merge + kink/activity/role normalisation is now cached keyed by the
  `encounters` array reference. Every reassignment (load, mutation before
  `await persist()`, failed-save rollback to raw `__lastGood`, `replaceAll`)
  misses automatically; `structuredClone` stays on return for 36 callers that
  mutate arrays in place. `__testOnlyReset()` added. Guarded by
  `encounterNormalisationCache.test.js` (3).
- **Paged Encounters rendering (`SHOS_Encounters_Prototype.jsx`):** 40 cards
  per page with incremental "Show more" / "Show less". `visible` stays the
  full filtered/sorted set for Select all / Deselect all, bulk archive/delete,
  month grouping runs on the current page (no empty month headers), and the
  page resets on every `visible` identity change. Accessible real `<button>`s
  with `aria-expanded`, stable `aria-controls="encounter-list"`, visible
  "Showing X of Y" status, `role="status" aria-live="polite"` on the bulk
  selection count, ≥44px targets, and keyboard focus handoff when "Show more"
  disappears. `smoke-test.cjs` filters to the exact card title before asserting
  a saved encounter is visible, so "Oldest first" + >40 records cannot strand
  a flow. Guarded by `encounterListPaginationGuard.test.js` (3) and 5 new
  longevity behavioural checks.
- **Measured result (V1-A, same 1,000-encounter / 2,000-log fixture):**
  `encounterNavMs` 5,621 → 316–426 ms, rendered cards 1,000 → 40,
  `homeClickActionabilityMs` 2,465 → 327 ms. Full-dataset integrity still
  asserted from the encrypted export (`1000 vs 1000`), with 35/35 longevity
  checks green. `homeRenderMs` ~15 s unchanged and explicitly not claimed fixed.
- **Accessibility audit fix:** `beta-sim` P3 exposed 3 axe `color-contrast`
  nodes on Medication's 16px bold adherence tiles (`#148a1e` on `#ecf7f4`
  4.09:1; `#d93838` on `#fcf1f1` 4.15:1). Switched those numbers to
  `T.actionGreenText` / `T.actionRedText` (text-safe variants) while keeping
  fill accents; `beta-sim` 0 axe violations again. `beta-sim.cjs` now records
  failing selectors and contrast measurements in its private report. Also
  raised the Medication "Dismiss the dose timing advice" icon to >=24px.
- **Quiet-hours coverage:** `src/repositories/quietHours.test.js` (7) now
  pins `isWithinQuietHours` / `quietHoursEndAfter` (midnight wrap, same-day,
  inclusive start / exclusive end, zero-length, exact-end deferral) — previously
  zero test references.

**Deliberately kept (explicit design decisions, documented in code):** Clinic
Visit `symptomTypeIds` vs `symptomsDiscussedIds` (tag vocabulary vs dated
occurrences); Contraception `intervalDays` vs `nextDueDate` (owner-requested
bidirectional convenience); Clinic Visit `location` vs `locationId` (legacy
free text vs registry address for Maps); Encounter `locationId` vs
`temporaryLocation` (saved place vs one-off hotel/room requested by owner);
`isFutureAppointment` vs `date` (booked-appointment flag, though Home now
derives from the date); `MenstrualFlow` "Spotting" vs `spotting`/`spottingDate`
(period flow level vs intermenstrual spotting); the two menu paths into
`LocationsScreen` (one editor, two navigation entries); and the two privacy
controls (disclosure level vs widget tier, CLAUDE.md architecture rule #5).
Obsolete or retired duplicates (`Testing.mostRecent`,
`Encounter.myDoxyPepStatus`, `ClinicVisits.resultIds`, `followUpNeeded`,
`Vaccination.clinicVisitIds`) are already out of the UI.
- **Remaining (measured 29 Dec):** 5 sub-24px target outlier screens /
  12 targets, all inline text links exempt under WCAG 2.5.8;
  human TalkBack/airplane-mode/iOS checks. Long lists were paged in the fifth
  pass below and extended to Testing on 29 Dec.

### 28 Dec (sixth pass) — readiness audit, blind spots and release pipeline

Project-manager readiness review (plan → challenge → replan) found quality debt
and two release-engineering gaps; all code/config items below were fixed before
the next device pass.

- **Anonymise three unmasked rooms:** `SHOS_ClinicVisits_Prototype.jsx` location
  picker (place names and postcodes), `settings/TrashScreen.jsx` (deleted record
  names) and `settings/NotificationHistoryScreen.jsx` (stored titles/bodies) now
  use `ANONYMISED`; `anonymiseDisplay.js` surface inventory and
  `anonymiseCoverageGuard.test.js` (23 tests) pin the widening.
- **a11y gate was auditing stale DOMs:** `scripts/a11y-gate.cjs` swallowed
  `waitForFunction` errors on screen markers, and clicked the Settings SVG with
  `.click()` (no such method on `SVGElement` in Chromium). Removed the catch,
  fixed the SVG click via `MouseEvent`, dismissed the App Lock prompt, returned
  to Home before the gear (reload resumes `lastActiveTab`), and made marker
  checks case-insensitive. This exposed **24 real `select-name` violations** on
  Widgets' privacy dropdowns (8 per viewport); added `aria-label` via
  `t("widgets.privacyFor", …)`. All 42 viewport/screen checks now genuinely
  audit and report 0 violations.
- **Vacuous smoke flow fixed:** `testAddContactCrud` previously filled a name
  and pressed Escape. It now fills all required fields across the three form
  tabs, saves, and asserts the created card renders.
- **CSP + outbound privacy:** removed `frame-ancestors 'none'` from the `<meta>`
  CSP (ignored by browsers and logged on every load; GitHub Pages cannot set
  headers, so web clickjacking is an accepted limitation); `cspGuard.test.js`
  pins no ignored directives and HTTPS-only `connect-src`. Extracted
  `resolveReportEndpoint()` and made `outboundPrivacyGuard.test.js` test
  http/https/invalid endpoints behaviourally.
- **Release pipeline hardening:** `build-apk.yml` now gates publishing on full
  `npm run verify` inside the publishing workflow, refuses `latest`/`main` tag
  force-moves, prevents a historical bisect dispatch from moving the live
  `secure` release, and publishes immutable per-commit `SHOS-secure-<sha>.apk`
  + checksum beside the mutable pointer. `play-aab.yml` gates on full verify
  and passes `-PshosVersionCode=$((100 + run_number))` to `build.gradle`, so
  closed-test uploads cannot be rejected for a repeated `versionCode`.
  Guarded by `ciWorkflowGuards.test.js` (17).
- **Challenge corrections (not defects):** App Lock/PIN and legacy encryption
  migration already have behavioural smoke flows (`smoke-test.cjs:782-826,
  975-1050`); `saveFailureRecoveryGuard.test.js` has 3 behavioural tests;
  `verify-changes.mjs` exits `2` when a gate is skipped for low RAM; the
  widened `connect-src` is a recorded 9 Dec owner decision.
- **Configurable screen-load setting (owner ask 28 Dec):** Encounter settings
  now offers 20 / 40 / 80 / 160 "Activities shown at once" with Show more /
  Show less; `encounterPageSize` is persisted in `AppPreferencesRepository`
  and sanitised on read. It changes only how many cards render — `visible`,
  totals, search, statistics, bulk selection and repository derivations always
  use the full dataset.
### 28 Dec (seventh pass) — docs tidy-up, safe clutter batch, diagnostics review

Owner approved "banners + drift fixes" for documentation, the "safe first batch"
for in-app clutter, and a read-only deep review of Developer diagnostics.

- **Documentation:** one-line dated superseded-by banners added to 8 dated
  reports lacking them (`GLOBAL-APPRAISAL.md`, `FULL-APP-ASSESSMENT.md`,
  `DEVICE-TEST-CHECKLIST.md`, `WIDGET-REVIEW-2026-10-20.md`,
  `A11Y-2026-12-13.md`, and 3 files under `docs/reviews/2026-11-17/`), never
  `docs/HISTORY.md` or historical bodies. Verified drift fixed: User Guide
  `0.2.0` → `0.3.0`; Release Decisions no longer pins a stale HEAD SHA;
  Device Pass header now points to its own Outcome section; root `AUDITS.md`
  title says historical; `docs/START-HERE.md` gained two pointer lines only;
  private `SHOS-artifacts/README.md` names `SHOS-app/SHOS` instead of old
  `SHOS-V2`. Negative-status, instruction and encoding guards all green.
- **Manage Lists data-loss risk closed:** `optionListUsage.js` now maps
  `ethnicity`, `build` and `locationType` to their real repository fields,
  with friendly labels and icons; `SOURCES` is exported and
  `optionListUsageCoverage.test.js` (3) asserts both directions (every
  `SEED_LISTS` key mapped, no dead mappings) plus the zero-move guard.
  `doReassociate` refuses to permanently delete an archived value when 0
  records moved, keeping it archived with honest feedback.
- **Stats honesty:** CSV and detailed tiles now read `loadsCount`, `fistCount`
  and `kinksInvolved.length` instead of nonexistent `loads`/`fists`/`kinks`;
  date-range labelled "Encounter date range · Activity only"; "Group by
  location" falls back to saved place strings when no registry id exists;
  raw-key session-only Customize checkboxes removed.
  `statsScreenCleanupGuard.test.js` (3) pins all three; `settingsEscapeToCloseGuard`
  was updated for the two remaining nested Stats overlays.
- **Dead lines removed:** `includeArchivedInContactCount` (0 readers/writers),
  owner-retired `followUpNeeded` (0 readers), and the contradictory
  `autoExportEnabled` "off by default" comment (now explains the folder gate).
  `snapshotFidelity.test.js` (14) confirms the frozen demo snapshot still
  recognises all seed encounters.
- **Gradle dependency cache (CI robustness):** Maven Central returned HTTP 429
  twice on 28 Dec when a fresh runner re-downloaded AGP, failing the APK build
  while all gates passed. `build-apk.yml` and `play-aab.yml` now cache
  `~/.gradle/caches` + wrapper keyed on Gradle inputs; `ciWorkflowGuards` (19)
  pins it.
- **Developer diagnostics review → owner chose "Add door + fire drill":** five
  files (`DeveloperToolsScreen.jsx` 768, `ErrorLogScreen.jsx` 249,
  `dataAnomalyScan.js` 424, `orphanReferenceCheck.js` 311,
  `referenceRepair.js` 248 = **2,000 lines**) are protective tools born from
  real integrity incidents, so nothing was deleted. Settings now puts the
  "Developer tools" row behind a labelled **"Advanced / diagnostics"**
  disclosure (Settings search still jumps straight to it), and a new
  `[33/33] diagnostics-fire-drill` smoke flow imports a synthetic backup with
  a deliberately broken contact reference, drives Check again / Toggle broken
  references / Check records again, saves a synthetic error-log note and
  asserts the Copy report + Export affordances. `advancedDiagnosticsGuard`
  (5) pins both halves.

### 29 Dec (eighth pass) — Home false alarm, Testing paging, crypto failure drill

- **Home "~15 s idle render" disproved:** the longevity simulator waited for
  `"Status at a glance"` (mixed case) in `document.body.innerText`, but
  `TYPE.sectionLabel` applies `textTransform: uppercase`, so the marker read
  `"STATUS AT A GLANCE"`. `waitForFunction` timed out at exactly 15,000 ms,
  was swallowed by `.catch(() => {})`, and reported a phantom 15 s render.
  Case-insensitive matching plus a `< 5000` bound measured **23 ms** to Home's
  status section appearing (`homeMountMs` 352 ms); `homeRenderMs` 15,021 → 23 ms.
  Note: this is time-to-visible-text, not a full React render-cost profile; the
  point is that there is no 15 s stall.
- **Last unbounded long list paged:** Testing rendered all 200 rows / 1,730
  DOM nodes on the 1,000-encounter volume fixture. Now uses the Encounters
  visual-only paging contract (`testingPageSize` 20/40/80/160 default 40 in
  Healthcare settings, Show more/less, full `entries`/`sorted` for counts,
  search, statistics and bulk selection). Global Search already caps at 30
  results per type, so no rendering cap was needed there. Longevity sim:
  35 → **41 checks, 0 failed**, including Show more/less and full-set totals.
- **Crypto migration failure-injection closed:** new `[8/34]
  encrypt-migrate-fail` smoke flow seeds a legacy plaintext key, injects one
  `localStorage.setItem` failure on its encrypted write, asserts the plaintext
  survives and `migrated` stays false, then reloads and asserts the retry
  encrypts it and completes. `cryptoMigrationFailureGuard` (1) and
  `testingListPaginationGuard` (3) pin both.
- **Static iOS Safari compatibility check:** no `findLast`, `toSorted`,
  `Object.groupBy`, `text-wrap`, `scrollbar-gutter`, `<dialog>` or
  `showOpenFilePicker` usage; the only newer CSS feature is `color-mix(in srgb,
  …)` (Safari 16.2+), alongside `structuredClone` (15.4+) and `100dvh`
  (15.4+ with `@supports` fallback). No code change needed; real iOS Safari
  hardware check still owed.

### 29 Dec (ninth pass) — second-model challenge, Healthcare list consistency, FHIR proof

Owner priority `2&3>5>4` (FHIR integrity + Healthcare consistency first, then
store polish, then tablet layout).

- **Read-only second-model challenge of the 29 Dec batch** (free tier first,
  exchange in `~/.shos-session-bus/exchanges.jsonl`): two valid findings were
  applied in `5e74144` — `role="status" aria-live="polite"` on both pager
  "Showing X of Y" lines, and honest wording that `homeRenderMs` measures
  time-to-visible-status-text, not a full React render-cost profile. The other
  three claims (wrong-key failure injection, paged Select all, deep-link miss)
  were disproved against real code.
- **Healthcare list consistency (measured, not speculative):** all five lists
  (Testing, Clinic Visits, Symptom Log, Vaccinations, Measurements) now use one
  translated live bulk-selection count (`common.selectedCount`,
  `role="status" aria-live="polite"`) and one translated `aria-label` on their
  list search input (4 previously had placeholder-only hardcoded English).
  The duplicate `testing.selectedCount` key was retired. Demo-seed measurement
  showed 167–259 DOM nodes per sub-tab, so no speculative paging was added
  beyond the measured Testing list. `healthcareListConsistencyGuard.test.js`
  (4) pins both directions plus full-set Select all across all five.
- **FHIR import integrity proof (already shipped in `e6dd1e3`, no new code):**
  all four historically logged defects are fixed and pinned by 12 tests —
  single-write `create(row, { archived: true })`, count-only dose unit check,
  `wk`/`mo` frequency divided into the custom interval, and
  `useOverlayBackHandler` while busy. Re-verified rather than re-fixed.

### 29 Dec (tenth pass) — contained wide-screen polish (owner's B-tier item 4)

Owner chose "contained wide-screen polish" over a two-pane tablet redesign:
`DESKTOP_WIDTH_THRESHOLD` in `responsive.js` lowered 900 → 820 so 820×1180
portrait and 1024×768 landscape tablets reuse the existing desktop multi-column
grid branches; every phone width (≤ 820px) stays on the identical mobile path.
- **Real contrast defect found by the new audit:** Contacts' "Incomplete"
  badge and "Missing mandatory details" text used `T.actionRed` (`#d93838`
  on `#f0edec` = 3.94:1, below WCAG AA 4.5:1) at tablet widths. Switched
  both to the existing `T.actionRedText` (`#C02020` light, brightened dark).
- **New harness:** `scripts/tablet-parity.cjs` audits 5 main screens ×
  2 tablet viewports (10 checks) for horizontal overflow, off-screen
  controls, h1 presence, axe via `page.evaluate(AXE_SOURCE)`, and sub-24px
  targets excluding WCAG 2.5.8 inline links; writes demo-only screenshots
  to private `SHOS-artifacts/play-prep/tablet-screenshots/`. **10/10, 0 axe,
  0 overflow, 0 page errors.** `tabletViewportGuard.test.js` (3) pins it.
- **Store polish (private `SHOS-artifacts/play-prep/` only):** 5 refreshed
  demo-only phone screenshots, deterministic 1024×500 feature graphic,
  BMAC listing-link caveat noted; nothing published.

### 29 Dec (eleventh pass) — adversarial review fixes, honest disclosures

Owner asked for a competitions scan, a security/hacking verdict, design
critique and a month-boundary pagination decision, then chose "fix all" after
two read-only challenges (free tier `29dec-plan-challenge`, then paid
`opencode-go/hy4` `high`, 0-day retention). External benchmarks: OWASP MASVS
v2.1 / MAS-L2 profile, WCAG 2.2 AA, CNIL/GDPR household-exemption guidance.

- **Competitions:** no high-value 2026 contest fits a no-AI, non-student,
  Android-first private-alpha diary. Mudita Mindful App Design Challenge kept
  as a watch item; contest entry dropped from the review plan (public APK +
  screenshot screening risk). External benchmarks used as review standards.
- **Real bug fixed — `WidgetPrefs.java:104` recovery:** AndroidX
  `EncryptedSharedPreferences` stores Tink keysets in two separate pref files
  (`__androidx_security_crypto_encrypted_prefs_key_keyset__` and `..._value_keyset__`).
  After an Android Auto-Backup restore the Keystore master key does not
  transfer; deleting only `shos_widget_prefs` made `create()` fail again on
  retry → permanently blank widgets with no in-app recovery. Now deletes all
  three and still fails closed (returns `null`, never plaintext).
  `widgetPrefsRecoveryGuard.test.js` (2) pins it; CI compiles the Java.
- **Honest partial-month label:** replaced the overshoot-cap proposal with
  `continuedMonthLabel()` in `dateGrouping.js` — labels a truncated month
  `"<Month> (continued)"` only when the next full-set record is in that same
  month. Encounters/Testing paging, status counts, focus handoff and the
  40→80→40 longevity contract are unchanged. `dateGrouping.test.js` (8).
- **Published-copy drift fixed:** Anonymise vs disclosure level, "no cloud" /
  sync FAQ vs Android Auto Backup, `network_security_config.xml` "three
  endpoints" (two fixed + optional user-typed), stale pre-t131 PIN comments
  in `cryptoService.js` and `PrivacyScreen.jsx`, CSP prose in `index.html`
  and `docs/RELEASE-DECISIONS.md`. Honest "what on-device does not cover"
  section added to `docs/USER-GUIDE.md`.
- **Debug-APK/WebView-debug proof:** downloaded published
  `SHOS-secure-94bd3c5.apk`, checked with `aapt` (targetSdk 36, no
  `android:debuggable`), confirmed zero `setWebContentsDebuggingEnabled` in
  Java; `releaseApkHardeningGuard.test.js` (1) pins it.
- **Disclosed / accepted:** auto-backup kept as decided with exact file list
  and E2EE condition; PIN entropy as a handover lock; grace/biometric DK
  copies, same-origin JS, unlocked/rooted OS, optional endpoint with no
  allowlist, no cert pinning, no AI, no virtualization, two privacy controls
  separate, Anonymise retained, page-size tiers retained.

### 29 Dec (twelfth pass) — published-surface drift fixed + preventive guard

Owner approved "fix 1–7 + preventive guards" after the multi-role assessment.

- **Fixed:** `ErrorLogScreen` bug report uses `__APP_VERSION__` (was hardcoded 0.2.0); `ShareScreen` caption points at secure APK (was frozen `latest/SHOS.apk`); privacy policy updated (29 Dec, correct Advanced / diagnostics reset path); `public/version.json` aligned with package version + current SHA (CI still stamps); `public/changelog.json` / `changelog.js` updated to 29 Dec; `package-lock.json` root version aligned to 0.3.0; README gained install/landing/privacy/guide links; added `LICENSE` (all-rights-reserved private alpha), `SECURITY.md`, issue template, PR template.
- **Preventive:** `publishedWordsGuard.test.js` enforces version metadata, no hardcoded old version in bug report, no frozen latest APK links, privacy-policy reset path/date sanity, README/licence/security/template presence. `docs/CHANGE-PROCEDURE.md` now documents the two-way published-surface rule.
- **Still owner-gated / not fixed here:** licence choice beyond conservative default (D1), Android Auto Backup policy (D2), PIN strength (D3), counsel/Play declarations (D4), root mockup clutter / old root `smoke-test.cjs` namesake (D5), full 3-model audit report capture.

### 29 Dec (thirteenth pass) — D1/D4 read-only decision briefs

Owner asked to consider the licence and Play/legal decisions before adb.
Prepared private `SHOS-artifacts/play-prep/d1-d4-decision-brief-29dec.md`
(public-safe process record) with completion markers.

- **Verified read-only:** privacy-policy URL returns 200; `play-aab.yml` runs
  the full gate, installs upload-key secrets, builds `bundleRelease` with a
  bumped `versionCode`, and uploads a 14-day AAB artifact without touching the
  `secure` APK path; local AAB signer matches the replaceable upload key
  fingerprint; app-signing key fingerprint recorded privately; Data Safety
  draft matches shipped HTTPS outbound paths (`api.github.com`, Nominatim,
  postcodes.io, optional user-typed endpoint); BMAC link is in-app only and
  needs Play-terms confirmation before any listing use.
- **Not done (owner-only):** counsel send, Play Support account-type answer,
  Console account/fee, signing-key enrolment, AAB upload, declarations/IARC,
  closed test, publication, and any licence change. No code changed.
- **Open questions flagged in the brief:** does Play count transient lookups
  as shared vs collected; account type; counsel answer on DoxyPEP wording;
  tester emails; whether to align `public/landing.html` with the habits-diary
  listing draft; BMAC donation-link terms.

### 29 Dec (fourteenth pass) — D4 first-gate pack armed

- Private sanitized `SHOS-artifacts/play-prep/d4-first-gate-pack-29dec.md`:
  ready-to-send Play Support account-type question, counsel destination +
  3-question shortlist, public-safe app context, do-not-send list, and gate
  completion marker. **Nothing sent; owner approval required.**
- `release-checklist.md` privacy-URL item ticked (HTTP 200 verified).
- `PLAN.md` points to the pack. D1=A recorded in `LICENSE`/`CLAUDE.md`;
  D2/D3/D5=A unchanged. No Console account, fee, enrolment, upload,
  declarations or publication performed.

### 29 Dec (fifteenth pass) — D4 first-gate owner decisions

- **1a = send yourself now:** owner will send the Play Support account-type
  question from their own Google account via the general enquiry form, before
  any fee. Exact copy/paste text and route are in
  `SHOS-artifacts/play-prep/d4-first-gate-pack-29dec.md`.
- **1b = defer counsel:** no solicitor contact until after the adb device pass;
  sanitized 3-question shortlist stays ready.
- `release-checklist.md` before-account items annotated; `PLAN.md` records the
  decisions. No fee, account, enrolment, upload, declarations, counsel email or
  publication performed.

### 29 Dec (sixteenth pass) — device pass on the current build

Owner enabled adb. L-144 constraints honoured: no unlock, no rotation change,
the owner's other open app untouched; airplane mode skipped; human TalkBack
left to the owner. All screenshots, backups, logcat and UI dumps stayed in
private `SHOS-artifacts/device-pass-29dec/`.

- **Verified from the Actions API at run time** (not a remembered prefix):
  `SHOS-secure-38429b9...apk` SHA-256 `af985c8b…003781` matched the published
  checksum; CI on `38429b9` green; `adb install -r` Success.
- **PASS:** in-place upgrade preserved all record counts and "Broken
  references: None found"; full backup/restore round-trip through the real
  Replace all data UI (732 records verified) with identical counts and no
  new errors; Advanced / diagnostics door + disclosure text + nested
  Developer tools row; paged Encounters ("Showing 40 of 76 activities" →
  Show more → "Showing 76 of 76" → Show less → 40); Encounter settings
  20/40/80/160; Healthcare "Tests shown at once" 20/40/80/160; notifications
  allowed with exact alarms and scheduled `TimedNotificationPublisher` alarms;
  Anonymise mode masking Home's newest contact (turned back off afterwards).
- **Confirmed as disclosed:** "Allow screenshots" default-on (screencap
  works); App Lock off with no PIN set; disclosure level Detailed.
- **Owed / inconclusive:** human TalkBack swipe, airplane mode (skipped),
  re-adding widgets (0 SHOS widget placements at baseline; adb cannot place
  them), the "Check saved data"/"Reload app" recovery dialog (guard-tested
  only), unsampled notification timing, and WidgetPrefs Keystore-loss
  recovery (needs a real Android backup restore). The process-death pass was
  not repeated (covered 27–28 Dec) to avoid global developer-setting changes.
- **Private findings for owner decision (details stay private):** baseline
  error log carried the legacy circular/DOM-event junk-field symptom from
  L-148 — no new errors appeared on the new build; and a possible Anonymise
  masking gap on one Home recent-activity row. Sanitised outcome:
  `SHOS-artifacts/device-pass-29dec/OUTCOME.md`.

### 29 Dec (seventeenth pass) — Anonymise masking gap closed

Owner approved the device-pass finding: with Anonymise ON, Home's "Last
encounter" row could show an encounter title containing a person's name
while "Newest contact" was masked. The row now uses the shared `ANONYMISED`
placeholder under the flag, with navigation unchanged;
`anonymiseCoverageGuard.test.js` pins the guarded ternary and the navigation
(24 tests). Local build/lint/encoding/negative-status/instructions,
anonymise guards (36), a11y ratchet (0 new) and beta-sim (22/0 axe) green.
The L-148 junk-field symptom remains a private personal-data upgrade item —
no public code change.

**Owner-gated / deferred:** Play Console setup (Data Safety, health
  declaration, IARC, privacy URL, counsel review, closed test), device pass on
  the current build, human TalkBack, airplane mode, and a real iOS Safari
  hardware check. Dated review folders (`docs/reviews/2026-11-17/`,
  `docs/DESIGN-AUDIT.md`, root `AUDITS.md`, `PLAY_STORE_LISTING.md`) are now
  labelled historical in their headers rather than used as a current queue.

### 30 Dec (eighteenth pass) - deep-audit consolidation (current-model, 3 hats)

- **Context:** Paid Go model reruns (A2/B2/C2) timed out/returned 0-byte output on 29 Dec. Cloudflare Workers AI (llama-3.3-70b-instruct-fp8-fast) was confirmed responsive on 30 Dec (micro-audits low-signal, saved privately). Current model completed 3 direct verification passes (A security/CI, B privacy/safeguarding, C QA/release hygiene).
- **A verified (no code change):** widget/boot receivers exported as required for system broadcasts; `network_security_config.xml` cleartext disabled with no exceptions; `MainActivity` applies `FLAG_SECURE` after `super.onCreate()` by default and clears only when the saved "allow screenshots" preference is enabled; no WebView debug / JS interface found in MainActivity; workflow permissions scoped (`build-apk` contents:write for release/tag only; others read-only).
- **B verified:** `profileShareService` uses explicit allowlist + never-shared sensitive-field list; `backupService` restore demotes App Lock/biometric flags when device slots are missing; plain export strips PIN/verifier/duress/lock credentials. **Fixed (B-MED-1):** misleading plain-export privacy-settings label clarified in `src/storage/backupService.js` (backup tests 12/12 pass).
- **C verified:** build-apk refuses frozen `latest/main` tag overwrite, serializes releases, uses `npm ci` + verify gate, requires signing secrets; read-only permissions on other workflows. Low-risk deferred hardening: action SHA pinning and Playwright install pinning.
- **Disclosed/accepted (no code change):** broad Auto Backup rules remain D2=A decided tradeoff; WidgetPrefs fails closed and clears all three EncryptedSharedPreferences keyset files on unrecoverable Keystore restore loss.
- **Completion marker:** achieved for current-model audit (findings verified/deduped; no rehashed closed topics). Private consolidation: `SHOS-artifacts/audits/deep-audit-29dec/CONSOLIDATED-30dec.md`.
