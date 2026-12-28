# SHOS-V2 — Current plan

This is the canonical queue for what comes next. Detailed item descriptions live
in `BACKLOG.md`; the dated record of shipped work lives in `docs/HISTORY.md`;
the audit index lives in `docs/audits.md` with `audit-tracker.json`.

## Current queue

1. **Dark + colour-blind contrast batch** (next code batch, measured by
   `scripts/theme-parity.cjs`): five dark+CVD colour-contrast failures across
   Home, Contacts, Encounter, Medication and Healthcare (3.03:1–3.77:1 where
   dark-resolved accents are used as filled button backgrounds with white text
   or as small text on dark surfaces). Exact measurements in `docs/audits.md`.
2. **Triage remaining measured follow-up defects from `docs/audits.md`:**
   12 sub-24px target outlier screens (mostly inline text links, plus a few
   18–20px icon controls), unpaginated long lists (~16–17 s Home mount with
   1,000 encounters), and App Lock/quiet-hours cycles in browser beta v2.
   Storage safety (no phantom writes, expired-Trash purge, near-quota warning),
   folder-permission memory, canonical location types + Untyped filter,
   dark-mode green Save/Add, and the highest-count tap targets were shipped in
   the 28 Dec batch.
3. **Remaining device-only release checks** (human/owner-gated; TalkBack left
   for end/later by owner instruction): airplane-mode pass (skipped at owner
   request), unsampled notification-timing checks (early-dose cancellation,
   individual Take body), and a human TalkBack swipe traversal at the end.
   The 27–28 Dec pass completed install, upgrade/restore round-trip, process
   death and sampled spot-checks (sanitised outcome in
   `docs/DEVICE-PASS-27DEC.md` and `audit-tracker.json` → `device_pass_27dec`).
   Use `docs/DEVICE-TEST-CHECKLIST.md` and `docs/DEVICE-TESTING.md`. The
   alpha/beta signing decision and its deferred private-keystore step are in
   `docs/RELEASE-DECISIONS.md` §6.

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
