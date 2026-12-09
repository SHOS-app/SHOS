# Free automated testing — what runs and what it cannot prove

All of this runs on the public repository's free GitHub Actions allowance. No
paid account, no card, and no upload of the APK to a third-party service.

## Already running before 9 Dec 2026

- Every push: build, lint, 2,555 unit tests, encoding, inherited-instructions,
  docs gate (`verify:fast`), plus the Playwright smoke suite and the axe
  accessibility ratchet in separate workflows.
- Nightly: `android-device-tests.yml` boots an Android emulator, installs the
  real APK and captures diagnostics.
- The web a11y gate and the source guards are part of the same local/CI runner.

## Added 9 Dec 2026

### Emulator round 2

`android-device-tests.yml` now runs API 28, 30, 34 and 36. API 24 is not in
the matrix because Google does not publish a default x86_64 system image for
it; a leg for it would fail for an image reason, not an app reason. minSdk 24
is still enforced by the build.

`scripts/android-probe.sh` now asserts, at the end of the run, the facts that
round 1 actually measured on hardware: the `com.shos.secure` package is
installed, version is 0.3.0, the process is alive after launch and after BACK,
at least ten widget providers are registered with the OS, and the homepage
screenshot is non-empty. All diagnostics are still captured before any
assertion is evaluated, so a red run keeps its evidence.

### Security audit

`security-audit.yml` runs weekly and on demand:

- `npm audit` — captured as JSON, reported, not a gate. As of 9 Dec it reports
  3 critical, 3 high and 4 moderate advisories, all in the dev/test toolchain.
- OSV-Scanner (Google, free) — reusable workflow, uploads SARIF.
- gitleaks — secret scan, report-only.
- `mobsfscan` — free open-source static mobile security scan run inside the
  runner against the source tree; no APK is uploaded anywhere.

The three report-only jobs deliberately do not fail the build. A known
dev-only advisory must not block a release; a human reads the report and
chooses an upgrade.

## What no free service can replace

A simulated device cannot judge TalkBack speech, real OEM notch/battery
behaviour, or how a particular launcher places widgets. Google's free
Accessibility Scanner still needs someone holding the phone. Those checks
remain in `docs/DEVICE-TEST-CHECKLIST.md` and need the owner.
