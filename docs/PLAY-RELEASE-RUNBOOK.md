# Play release runbook

Public-safe process record. Signing keys, credentials and private drafts live
outside this repository and are never documented here.

## Status

The sideload path is the private-signed `secure` APK from `build-apk.yml`. A
separate manual workflow, `play-aab.yml`, builds an App Bundle signed with a
replaceable upload key. The existing private release key is intended to be
enrolled as the Play app-signing key so sideloaded installs can update from
Play. No Play Console account, listing or publication exists yet.

## Order of work

1. Ask Google Play Support whether a personal developer account is acceptable
   for a no-backend, on-device diary app in the health category. Decide account
   type before paying the registration fee.
2. Create the Play Console app with package `com.shos.secure`.
3. Enrol the existing private signing key as the Play app-signing key. This is
   irreversible; verify its fingerprint locally first.
4. Register the separate upload key when prompted. The AAB workflow already
   signs with it.
5. Run `Build Play AAB (manual)`, download the `.aab`, upload it to a draft
   release. Do not publish.
6. Complete Data Safety, the health declaration, a public privacy-policy URL,
   content rating and the store listing. The listing must state that the app is
   not a medical device.
7. Run a closed test with 12 testers for 14 continuous days, then publish.

## Verification before upload

- Full CI gate green (`npm run verify` in CI).
- AAB certificate matches the registered upload key.
- Listing and screenshots use demo data only — no real names, dates, locations
  or identifiers.
- Privacy policy matches shipped outbound calls and storage behaviour.

## Rules

- No credentials, keystore paths, account emails or private artifacts in this
  repository.
- The `secure` APK release remains the sideload path during testing.
- Nothing is published without owner approval.
