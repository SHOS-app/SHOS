# SHOS-V2 — Current plan

This is the canonical queue for what comes next. Detailed item descriptions live
in `BACKLOG.md`; the dated record of shipped work lives in `docs/HISTORY.md`;
the audit index lives in `docs/audits.md` with `audit-tracker.json`.

## Current queue

1. **Finish the remaining device-only release checks.** The 27–28 Dec pass on
   `9c19b36` completed install, upgrade/restore round-trip, process death and
   sampled 27 Dec spot-checks (sanitised outcome in `docs/DEVICE-PASS-27DEC.md`
   and `audit-tracker.json` → `device_pass_27dec`). Remaining: human TalkBack
   swipe traversal, airplane-mode pass (skipped at owner request), and unsampled
   notification-timing checks (early-dose cancellation, individual Take body).
   Use `docs/DEVICE-TEST-CHECKLIST.md` and `docs/DEVICE-TESTING.md`. The
   alpha/beta signing decision and its deferred private-keystore step are in
   `docs/RELEASE-DECISIONS.md` §6.
2. **Triage measured follow-up defects from `docs/audits.md`:** 23 sub-24px
   target outliers, expired-Trash byte leak (`purgeExpired()` has no caller),
   and unpaginated long lists (~16–17 s Home mount with 1,000 encounters).

Closed items and their evidence belong in git and `docs/HISTORY.md`, not here.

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
| Archived handovers | `docs/archive/` |

The canonical audit home is `docs/audits.md`. The root `AUDITS.md` is retained
as historical evidence and carries its own archive notice.
