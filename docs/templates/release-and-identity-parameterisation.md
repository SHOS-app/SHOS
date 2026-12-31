# Release & identity parameterisation checklist

Avoid hardcoding app identity into release workflows.

## Identity values (define once)
- [ ] App name (display)
- [ ] Package / bundle ID (e.g. `com.example.app`)
- [ ] Web URL / PWA scope
- [ ] GitHub repo/org
- [ ] Release tag(s) (`latest`, `beta`, `secure` etc.)
- [ ] Signing key/keystore alias
- [ ] Contact/support email

## Workflow inputs / vars
Make these configurable (workflow inputs or env/vars), not scattered literals:
- [ ] tag name
- [ ] package id
- [ ] APK/AAB artifact name
- [ ] release title/body source
- [ ] versionCode / versionName source
- [ ] upload target (GitHub release / Play track)

## Release rules
- [ ] Every store upload bumps versionCode.
- [ ] Immutable per-commit artifact kept (with checksum).
- [ ] “Latest” pointer is separate from immutable artifacts.
- [ ] No force-move of protected tags/branches without explicit decision.
- [ ] CI builds/tests gate publishing.
- [ ] Rollback path documented (previous known-good artifact).

## Signing / secrets
- [ ] Signing material never in repo.
- [ ] CI secrets named clearly (`ANDROID_KEYSTORE_*`, etc.).
- [ ] Local build instructions separate from CI secrets.

## Public/private boundary
- [ ] Public repo contains no personal data, no real screenshots, no device dumps.
- [ ] Release notes/changelog use demo/sanitised examples.
- [ ] Privacy policy matches actual app behaviour.