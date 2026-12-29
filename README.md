# SHOS — Sexual Health Operating System

A personal sexual health + lifestyle tracker for one user. Not an EHR,
not a clinical record system, no clinical advice. On-device only — no
backend, no cloud sync, no accounts. Ships as an Android APK
(Capacitor) and a web/PWA build.

See [`CLAUDE.md`](./CLAUDE.md) for architecture rules, current known
issues, and where things live — kept current, unlike this file's old
version was. For AI sessions and contributors, [`docs/START-HERE.md`](./docs/START-HERE.md)
is the short entry point. For users, the [`docs/USER-GUIDE.md`](./docs/USER-GUIDE.md)
has the FAQ, troubleshooting table, privacy layers and settings reference;
plain-language terms are in [`docs/GLOSSARY.md`](./docs/GLOSSARY.md).

## Install / try it

- **Web app (PWA):** [SHOS web app](https://SHOS-app.github.io/SHOS/) — install from the browser for an app-like experience.
- **Android (private alpha):** download the current signed APK from the [secure release](https://github.com/SHOS-app/SHOS/releases/download/secure/SHOS-secure.apk). This is a privately signed evaluation build (`com.shos.secure`); keep a backup before moving data between builds.
- **Share/install card:** [`public/share.html`](./public/share.html) (QR codes) and the in-app Settings → Share SHOS screen.
- **Privacy policy:** [`public/privacy-policy.html`](./public/privacy-policy.html).

For how to use the app, see [`docs/USER-GUIDE.md`](./docs/USER-GUIDE.md) (FAQ, troubleshooting, privacy layers, settings). Plain-language terms are in [`docs/GLOSSARY.md`](./docs/GLOSSARY.md). A user-friendly public page with the guide, privacy explanation, safe error reporting and FAQ is at [`public/help.html`](./public/help.html) (live: `https://SHOS-app.github.io/SHOS/help.html`).

## Running locally

```
npm install
npm run dev
```

## Structure

- `src/App.jsx` — app shell: routing, global state, notification
  banners, App Lock/decoy mode. Feature screens live in `src/modules/`,
  not here.
- `src/main.jsx` — Vite/React entry point.
- `src/modules/` — one file per feature area (`SHOS_<Feature>_Prototype.jsx`):
  Contacts, Encounters, Medication Dashboard, Healthcare (Testing,
  Clinic Visits, Menstrual & Contraception & Pregnancy, Symptoms,
  Vaccinations), Home, Settings, Global Search, My Profile, Clinic
  Card, Attachments, Episodes (Timeline), Partner Notification,
  Registry Management, Option List Editor.
- `src/repositories/` — data layer (`getAll`/`getById`/`create`/`update`),
  localStorage-backed via `src/storage/storageAdapter.js`.
- `src/registries/` — small shared vocabularies (Kinks, Chems,
  Protection, Symptoms, Organisms, Results).
- `src/calculations/` — pure derived-data functions and the
  `*ReminderSync.js` notification-scheduling glue.
- `src/storage/` — cross-cutting platform services: backup/export,
  notifications, biometric auth, location, calendar sync, update
  checks.
- `android/` — the Capacitor native Android project.

## Building the Android APK

Handled by `.github/workflows/build-apk.yml` on every push to `main` —
publishes a privately signed build for evaluation to a public GitHub Release
tagged `secure`, as `SHOS-secure.apk`. The earlier `latest` tag and its
debug-signed `SHOS.apk` are frozen as the old app (`com.shos.app`). To build
locally with the same key: `npm run build && npx cap sync android && cd android &&
./gradlew assembleRelease` (needs the owner's private `keystore.properties`).

Upgrading from the old app is a migration, not an in-place update: Android
treats a different signing key as a different app. Export a backup from the
old app, install the new one, then import with **Replace all**. App Lock PIN,
widget data and widget layout do not travel; set a fresh PIN and re-add the
widgets. Calendar entries created by the old app may duplicate. See
`docs/RELEASE-DECISIONS.md` §7.

## Beta testing

SHOS is a public alpha. The repository ships with demo data and sanitized
evidence only; records you enter stay on your device. The APK is privately
signed but is still an evaluation build, not a production release.

- **Android:** download the current beta APK from the
  [`secure` release](https://github.com/SHOS-app/SHOS/releases/download/secure/SHOS-secure.apk).
  Android may ask you to allow installation from unknown sources.
- **Web/PWA:** open the [hosted app](https://SHOS-app.github.io/SHOS/).
  On iPhone or iPad, use Safari → Share → Add to Home Screen.
- **Feedback:** use [GitHub issues](https://github.com/SHOS-app/SHOS/issues)
  or the email link in Settings → About.

Do not include personal health data, names, dates, locations, or identifiers in
issues or email. If you use Settings → Developer tools → Error log → Copy
report, review and remove identifying details before pasting it. Screenshots,
backups, and device dumps follow the same private-data rule in
[`docs/CHANGE-PROCEDURE.md`](./docs/CHANGE-PROCEDURE.md).
