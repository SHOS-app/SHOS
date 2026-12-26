# Owner feedback fixes — 26 Dec 2026

Dated record of the four items reported from real use on `5d28f8d` and shipped on top of `fa6f495`.

## Medication reminders

1. **Early dose cancels that day's scheduled reminder.** `fixedModeDueSlot` previously advanced a slot only when the last logged dose was at or after it. A daily 04:00 medication taken at 02:00 therefore stayed in `upcoming` and `syncMedicationReminders()` armed the 04:00 notification for a dose already taken. It now treats a dose within the existing `DOUBLE_DOSE_FLOOR_FRACTION` (half-interval) window before the next slot as covering that slot, so the next reminder is the following day's slot. Guarded by `src/calculations/medicationMissedDailyDose.test.js` and the end-to-end `src/calculations/earlyDoseReminderGuard.test.js` (both use real log shapes, not a bare med fixture).
2. **Taking an individual medication withdraws the current due notification.** `logDose` now awaits `syncMedicationReminders(true)`, which explicitly cancels the fixed-id notification before rescheduling unless an active dose snooze owns it. Fixed-id scheduling alone could leave a stale body listing a consumed medication when `shouldAnnounceDue` returned early. Bulk-log uses the same path.

## Locations

3. **Home's Locations shortcut opens Locations, not the Settings root.** `App.jsx` passed `initialScreen="locations"`, but `SettingsScreen` initialised `showLocations` to `false`. It now reads `initialScreen` like Calendar and About.
4. **Locations show their linked records.** `LocationsScreen` already computed `usedByCount` and discarded it. It now builds real encounter and clinic-visit links per location, shows "Used in N records" with date-sorted chips that deep-link to the exact record through `onNavigateToRecord`, and offers an "Edit locations" button that opens Manage Lists directly into the Locations registry (`initialRegistry`).

## Global Search

5. **Kink-first search.** Global Search already fuzzy-matched `statedKinks` and `kinksInvolved`, but rows did not say which kink matched and there was no way to browse by kink. Results now carry `kinkPairs`; encounter rows carry attendee names (`detail`) alongside their date, and result rows show the matched kink, who and when. Chips built from kinks actually present in the index filter contacts and encounters by kink, with or without a typed query. Anonymise mode still masks contact names and attendee names. Guarded by `src/components/globalSearchKinkGuard.test.js` against real seed data.
