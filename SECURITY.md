# Security

SHOS handles sensitive sexual-health and personal data. Please report
security issues privately.

## Reporting a vulnerability

- Email: adminshos@gmail.com
- Subject: `SHOS security report`
- Do **not** open a public GitHub issue for a security vulnerability.
- Do **not** include real health data, names, dates, locations, device
  identifiers, backups, screenshots of real records, or credentials.

Include, if possible:

- the app version / build SHA (Settings -> About, or the APK filename)
- device/OS/browser version
- steps to reproduce using demo data only
- the impact you observed

## In-app diagnostics

Settings -> Support -> Advanced / diagnostics -> Developer tools contains
the on-device error log. If you share a report, review and remove any
identifying details first.

## User-friendly help

`public/help.html` (live at `https://SHOS-app.github.io/SHOS/help.html`)
has the guide, privacy explanation, FAQ, and a "Build a report" form that
copies a report to the clipboard without sending anything automatically.
It restates the no-personal-data rule for issues and feedback.

## Scope notes

- SHOS has no backend, no accounts, and no cloud sync by design.
- The Android app stores records on-device and encrypts app-owned records
  at rest.
- Android system backup, exports you create, and OS surfaces (notifications,
  widgets, screenshots when enabled) are outside the app's own encryption
  boundary; see `public/privacy-policy.html` and `docs/USER-GUIDE.md`.
