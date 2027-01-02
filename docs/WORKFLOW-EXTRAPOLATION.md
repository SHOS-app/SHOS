# Extrapolating SHOS's workflow to another app (28 Dec 2026)

Plain-language review requested by the owner: if we build a second app, which
parts of how SHOS works can be lifted as-is, and which parts are load-bearing
only because we've spent months patching them here? Metaphor: SHOS is a **workshop
that grew its own tools**. Some tools are generic; others were custom-welded for
this one product and will cut the next one if copied blindly.

## What transfers well (the portable toolkit)

| SHOS mechanism | Why it travels |
|---|---|
| Four-layer model (Registries -> Records -> Workflow -> Workspaces), "enter once, reuse everywhere", "store facts, derive state" | A clean way to stop a second app from storing the same fact in two boxes that disagree. |
| Repository / calculation / sync split | Keeps data access, pure rules and real side effects in separate drawers; bugs become traceable to a line instead of a guess. |
| One owner per rule (`designTokens.js`, `changelog.js`, `anonymiseDisplay.js`, `storageAdapter.save`, `verify-changes.mjs`) | Like one master switch per room instead of ten light switches that drift. |
| Guard-ratchet philosophy (baseline that can't grow silently) | Practical for any codebase that can't pause to fix all old debt at once. |
| Session bus (claims, lessons, notices, pool) + docs state map | Lets two AI sessions work in one checkout without overwriting each other, and gives the next session memory. |
| Encrypted local-first storage with `lastGoodValues` rollback + backup round-trip | The safety net for any offline personal-data app. |
| Browser automata (beta personas, visual parity, theme parity, longevity) + CI full gate | A second pair of eyes that runs on every push, not only when someone remembers. |
| Immutable per-commit release artifacts + published checksum | The "sealed jar with a labelled lid" that lets a tester prove they have the exact build. |

## Weaknesses the extrapolation exposes (what we had to fix, and what is still fragile)

1. **Hand-maintained inventories go stale like a checklist taped to a wall while the house is remodelled.** SHOS needed guards just to keep its own lists honest: `styleColourBaseline.json`, `persistRollbackGuard`'s "22 sites", `anonymiseCoverageGuard`'s `SHOWS_A_NAME`, `smallTapTargetsGuard`, and `a11y-gate.cjs`'s screen markers. On 28 Dec the a11y markers had been silently timing out and auditing a stale DOM - an empty checklist reporting "all clear". **For a new app:** derive inventories from code (AST/coverage both ways) rather than typing counts by hand, and never swallow a marker timeout.
2. **Blueprint inspection is not the same as turning the key.** Many SHOS guards read source text instead of running the behaviour (`vaultBootFailureGuard.test.js`, `widgetBootBlank.test.js`, `notificationTakeAllColdStartGuard.test.js`, `outboundPrivacyGuard.test.js`). This pass converted quiet-hours, report-endpoint HTTPS, contact CRUD and a11y gates into real drives, but native alarms and widget blanking still rely on static checks. **For a new app:** every release-critical promise gets a behavioural test from day one; a text guard is a smoke alarm, not a fire drill.
3. **Dated reports pinned next to today's status mislead the next manager.** SHOS has `docs/audits.md`, `audit-tracker.json`, `PLAN.md`, `docs/HISTORY.md` (verbatim), `docs/DESIGN-AUDIT.md`, `docs/reviews/2026-11-17/`, `docs/archive/AUDITS.md`, `docs/archive/PLAY_STORE_LISTING.md`, plus Notion and the session bus. The 28 Dec readiness review found contradictory counts (38 accepted a11y issues vs an empty baseline, 30 vs 35 longevity checks, a device-pass report naming an older commit). We reconciled the tracker and added historical banners. **For a new app:** one live "what is true now" file, one dated history file, and a rule that a dated review never double as a queue.
4. **Release workflows are a custom press sized for one bottle.** `build-apk.yml` hardcodes the `secure` tag, `com.shos.secure` package, and private signing secrets; `play-aab.yml` needed a `versionCode` bump added before its second upload. The 28 Dec pass moved gating inside the publishing workflow, blocked `latest`/`main` force-moves, blocked historical bisect builds from moving the live release, and added immutable per-commit artifacts. **For a new app:** parameterise tag/package/channel from the start, and ship immutable artifacts alongside any mutable "latest" pointer.
5. **The local gate is tuned to this laptop, not to every machine.** `verify-changes.mjs` skips on low RAM and exits `2` (so it cannot pass silently), but local unit suites take ~8-15 minutes on 4 GB while CI has ~7 GB; browser automata depend on a preview server on port 5183 that dies after an hour. **For a new app:** make the local loop genuinely fast and keep CI as the single authority, with no fixed-port background server that can vanish mid-sweep.
6. **Real-device truth is still a human hand.** `android-device-tests.yml` / `android-probe.sh` assert package/widget counts only; notification timing, widget privacy tiers, App Lock cold boot, human TalkBack and airplane mode are still manual, and evidence must stay private. **For a new app:** define the device checklist before the first release and automate at least notification delivery and cold-boot state through the native test harness.
7. **Privacy/legal copy does not travel.** Data Safety answers, health declarations, changelog accuracy and disclosure wording are specific to what an app actually sends off-device. SHOS has a static source check (`outboundPrivacyGuard.test.js`), now backed by a behavioural HTTPS test, but Play Console declarations remain owner actions. **For a new app:** derive the disclosure from a single outbound-path inventory that tests actually exercise.
8. **The session bus is powerful but machine-local.** Claims, lessons and notices live in `~/.shos-session-bus/`, deliberately outside the repo. A second app either gets its own bus or a portable subset checked into its docs. **For a new app:** decide on that boundary before two sessions start editing.

## Minimal starter order for a second app

1. Set up the single gate runner (`verify`), one docs state map, and the session-bus claiming rule **before** writing features.
2. Establish one owner per rule (design tokens, storage adapter, privacy display, changelog) and one write chokepoint for storage.
3. Write behavioural tests for the three things that would destroy trust if wrong: saving data, restoring data, and notifications/privacy.
4. Set up the release pipeline with immutable per-commit artifacts, a protected rollback tag, and a version bump on each store upload.
5. Only then add automata and device passes - and never let a marker timeout or skipped check report "clean".

## Starter templates (added 31 Dec 2026)

- `docs/APP-IDEAS-AND-TEMPLATES.md` - quick market-signal note and template index.
- `docs/templates/new-app-starter-checklist.md` - practical bootstrap checklist.
- `docs/templates/new-app-repo-skeleton.md` - suggested repo structure/ownership rules.
- `docs/templates/release-and-identity-parameterisation.md` - release/app identity parameterisation.
- `docs/templates/device-and-privacy-test-plan.md` - device/privacy release checklist.
- `docs/templates/privacy-first-app-brief.md` - one-page brief.
- `docs/templates/sexual-health-lgbtq-feature-brief.md` - sensitive-feature brief.
- `docs/templates/patient-handover-template.md` - non-clinical handover note template.
- `docs/templates/unit-training-session-plan.md` - training session plan.
- `docs/templates/key-contacts-directory-template.md` - key contacts directory.