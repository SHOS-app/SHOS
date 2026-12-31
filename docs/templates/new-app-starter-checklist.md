# New app starter checklist (from SHOS)

Use this before building features.

## 1) Decide the boundary (day 1)
- [ ] What is the app for? (one sentence)
- [ ] Who is it for? (one person / volunteers / public)
- [ ] What it is **not** (e.g. not medical advice, not an EHR, no diagnosis)
- [ ] Data stays where? (local-only / cloud / accounts) — choose deliberately
- [ ] What data must never leave the device?

## 2) Set up the “workshop” first
- [ ] One gate command (`npm run verify` / CI) that runs the same checks.
- [ ] One “what’s true now” doc + one dated history/changelog.
- [ ] One owner per rule (tokens, storage, privacy copy, versioning).
- [ ] Session/task log (so work doesn’t get lost between sessions).

## 3) Build the safe core (before features)
- [ ] Storage adapter with defensive defaults (`{...defaults, ...stored}`).
- [ ] Backup export + restore (round-trip tested).
- [ ] Rollback on bad write (keep last good values).
- [ ] Migration rule: verify destination before deleting source.
- [ ] If sensitive: encryption at rest / app lock plan.

## 4) Privacy & trust
- [ ] List every path data can leave the device (share/export/network). Test them.
- [ ] Plain-language privacy note (what is stored, where, what is sent).
- [ ] No secrets/real personal data in repo, issues, screenshots, or logs.
- [ ] “Delete/export my data” path.

## 5) UI/UX basics
- [ ] Design tokens (colour/type/radius) — one source of truth.
- [ ] Touch targets >= 44px for key actions.
- [ ] Labels/text visible (not icon-only without explanation).
- [ ] Dark mode/accessibility checks.
- [ ] Empty/loading/error states.

## 6) Release safety
- [ ] Immutable build artifacts per commit (keep checksums).
- [ ] Version bump rule before store upload.
- [ ] Smoke test on real device (install, open, backup/restore, notifications).
- [ ] Rollback plan.

## 7) SHOS-specific lessons to copy
- Derive inventories from code; don’t hand-maintain counts.
- A guard that can silently do nothing is worse than no guard.
- Behavioural tests for save/restore/notifications/privacy promises.
- Never let a timeout/skipped check report “clean”.