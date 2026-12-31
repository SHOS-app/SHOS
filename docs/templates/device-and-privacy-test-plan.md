# Device & privacy test plan (template)

Use before release. Mark each item: pass / fail / not run / not applicable.

## A. Install & boot
- [ ] Fresh install opens cleanly
- [ ] Upgrade/migration path tested (backup -> install -> restore)
- [ ] Cold start after reboot
- [ ] Offline start

## B. Core data safety
- [ ] Create/edit/delete record
- [ ] Data persists after app close/reopen
- [ ] Backup export works
- [ ] Restore works (round-trip)
- [ ] Bad/partial restore does not destroy good data

## C. Privacy
- [ ] App lock/PIN works (if present)
- [ ] Wrong PIN fails safely
- [ ] Lock screen does not leak sensitive content
- [ ] Notifications respect privacy mode
- [ ] Widgets respect privacy mode (if present)
- [ ] Screenshot/screen recording behaviour checked (if required)
- [ ] Share/export warns or limits sensitive data as designed

## D. Notifications / reminders
- [ ] Fires at expected time
- [ ] Tap opens correct screen/action
- [ ] Dismiss/snooze behaves correctly
- [ ] Works after reboot / app killed (platform-specific)

## E. Accessibility (human)
- [ ] Screen reader reads key controls in order
- [ ] Buttons/links have names
- [ ] Touch targets usable
- [ ] Text readable in light/dark modes

## F. Network/privacy audit
- [ ] No unexpected outbound requests
- [ ] All outbound endpoints documented
- [ ] Links use HTTPS where applicable

## Evidence (private)
- Device/model/OS:
- App version/build:
- Tester:
- Date:
- Notes/screenshots location (private only):