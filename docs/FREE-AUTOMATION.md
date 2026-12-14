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

## Volume and quota guards added 9 Dec 2026

- `timezoneTravel.test.js` pins the two properties the app is built on: the
  wall-clock digits you typed never change when the device moves zones, and a
  real 4-hour interval is still 4 real hours when the stored offset is used.
- `backupService.test.js` now imports 10,000 records containing null, string
  and nested-array elements and proves sanitisation removes only the bad ones.
- `storageAdapter.test.js` injects a quota failure and proves the previous
  ciphertext is untouched byte-for-byte while a clear banner message says the
  NEW change was not saved. A quota failure is a lost new record, not
  corruption of old records.
- Settings → Developer Tools warns above 4 MB of SHOS storage, because the
  export payload crosses the usual 5 MB ceiling at roughly 14,000 records and
  encryption expands stored values further.

## Storage capacity work (Level 0)

- The silent plain backup copy in the public Documents folder has been removed
  from the native export path. A backup now reaches only the OS Share sheet, so
  a synced cloud folder cannot upload an unencrypted copy without the user
  choosing to save it there.
- Images added to a Test or Clinic Visit are resized to a 1600 px longest edge
  and encoded as JPEG at quality 0.8 before they enter the record. Non-images
  and canvas failures fall back to the untouched original; a compressed result
  that is larger than the original is discarded. The shared helper lives in
  `src/storage/imageCompression.js` and is unit-tested.

## Optional cloud, without app credentials (Levels 1–2)

- Manual encrypted export now carries a disclaimer: after the file is shared,
  access is the user's responsibility; keep the cloud account secured.
- Automatic backups are encrypted envelopes written only to a folder the user
  picked through Android's folder picker. A synced Drive/OneDrive folder gives
  semi-automatic off-device copies without any provider login or token in SHOS.
  With no folder chosen, automatic backup does nothing — there is no silent
  plain copy in public Documents. Web/PWA has no encrypted auto-backup; use
  manual encrypted export there.
- The backup password is held in the device keystore via `secureSet`, which has
  a localStorage fallback. `backupPassword.js` accepts only `backend ===
  "secure"` and refuses web/PWA, so the password is never written in the clear.
- Setup shows the password once and requires the user to confirm they saved it
  outside the phone. A 30-day reminder appears until that confirmation. There
  is no password rotation in v1: older backup files keep the password they
  were written with.

## Fresh human-eye pass (10 Dec)

Current build screenshots were taken from the running web app and inspected
directly (the vision agent's model was unavailable). Onboarding consent, Home,
Contacts, Healthcare, Settings, Backup & Export and Automatic backups were
reviewed. Two copy/state defects were found and fixed: the Automatic backups
screen still described a plain Documents copy, and on web/PWA the toggle
appeared on although no folder picker exists. It is now disabled and greyed
there, with an explicit note that web uses manual encrypted export. The
remaining visual outlier is the Home status-card grid leaving one card alone
in a second row; no functional risk. Full notes are private in
`SHOS-artifacts/visual-qa/visual-critique-9dec.md`.

## Local test stability (14 Dec)

`vitest.config.ts` caps local workers at 2 (CI keeps its own default). This
stops the intermittent "[vitest-worker] Timeout calling onTaskUpdate" gate
failure that happened twice under low RAM with no failing assertion.

## What no free service can replace

A simulated device cannot judge TalkBack speech, real OEM notch/battery
behaviour, or how a particular launcher places widgets. Google's free
Accessibility Scanner still needs someone holding the phone. Those checks
remain in `docs/DEVICE-TEST-CHECKLIST.md` and need the owner.

The CVD-safe palette already exists and is documented in
`src/repositories/moduleColorRepository.js:60-124` (Okabe-Ito-derived hues,
darkened against protanopia/deuteranopia/tritanopia simulation; Home moved to
violet to avoid the warm confusion cluster). `paletteContrast.test.js` and
`bannerSurfaceContrast.test.js` guard it.

A 390x844 screenshot matrix was captured on 10 Dec 2026 across light, dark,
in-app CVD preset, deliberately poor custom colours, and CSS-simulated
deuteranopia/protanopia (70 screens). The private script is
`SHOS-artifacts/visual-qa/capture-matrix-10dec.cjs`. It found two real defects,
both now fixed: `applyRealAccentOverrides()` never populated the `overrides`
map that `resolveDarkAccent()` checks, so dark mode ignored the CVD/custom
colours of every module with a hand-picked companion; and the bottom nav used
a module-load string copy of the accent, so it never followed a custom palette.
Guards: `darkAccentOverrideGuard.test.js`, `navAccentLiveGuard.test.js`.
Colour scheme now warns when a chosen accent would carry white text below
4.5:1 and offers a darker version of the same hue; it never changes the choice
without a tap. The app still does not globally pick a dark foreground from an
accent's luminance.

An appropriateness review of proposed new features (13 Dec) concluded that an
outbound-log screen, a one-page clinic summary and quick-capture text parsing
would duplicate what already exists (privacy policy + Data & network, the
multi-page Clinic Card PDF, and registry pickers + quick-add). Instead of adding
screens, `src/storage/outboundPrivacyGuard.test.js` hardens the existing
promise: it proves the real outbound call sites still exist and asserts that no
request URL, user-set endpoint, coordinate or postcode is stored or logged.

On 13 Dec the accepted 38 `nested-interactive` findings were fixed (Encounter
status dot is a non-focusable image; Home rows use a real button with the info
affordance outside it). The full axe sweep is clean at both viewports and
`a11y-baseline.json` is now `{}`. See `docs/A11Y-2026-12-13.md` for the WCAG
2.2 gap audit; the zero baseline is not by itself an AA claim.
