# New app repo skeleton (template)

A simple starting shape (based on SHOS lessons). Adjust to fit the app.

## Suggested structure

```text
app/
  src/
    modules/            # one screen/feature area per file
    components/         # shared UI only after real reuse
    repositories/       # data access (one per domain)
    calculations/       # pure rules/formatting/derivations (no I/O where possible)
    storage/            # platform services (backup, notifications, fs, auth)
    registries/         # small vocabularies/options
  android/              # native project (if Capacitor)
  docs/
    START-HERE.md
    USER-GUIDE.md
    CHANGE-PROCEDURE.md
    WORKFLOW.md
  scripts/
    verify-changes.mjs
  .github/workflows/
```

## Ownership rules (set early)
- **One owner per fact/rule** (tokens, version, privacy copy, storage adapter).
- **Repository = data access**, **calculation = pure logic**, **sync = side effect**.
- Every new repository wired into backup/restore in the same change.
- Defensive reads: merge with defaults (`{...DEFAULTS, ...stored}`).
- Archive before hard delete where possible.

## Minimum docs
- `README.md` — what it is, install/run, privacy note.
- `docs/START-HERE.md` — where truth lives.
- `docs/CHANGE-PROCEDURE.md` — verify/commit/release steps.
- `docs/APP-IDEAS-AND-TEMPLATES.md` or product brief.

## Minimum gates
- build
- lint/typecheck
- unit tests
- encoding/instructions checks (if using AI agents)
- smoke test
- docs/state check

## “Don’t copy blindly” list
- SHOS package IDs, release tags, signing secrets.
- SHOS-specific clinical/sexual-health copy.
- Hand-maintained counts/lists without a guard.
- Text-only guards for release-critical behaviour.