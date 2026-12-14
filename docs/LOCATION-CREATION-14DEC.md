# Location creation and Home shortcut — 14 Dec 2026

## Encounter form

A "+ New location" control sits under the location picker in the Attendees &
Location card. It reveals three fields:

- **Location name** (required) — saved through `LocationsRepository.create`.
- **Address** (optional).
- **Link to contact** (optional) — stored in the existing `relatedContactId`
  field, so no repository or backup change was needed.

Saving creates a reusable location and selects it on the encounter. An empty
name is refused with a visible message. Nothing is created until "Save
location" is tapped.

## Home

A Locations shortcut now sits beside Calendar below Clinic Card/Episodes. It
opens Settings → Locations via the same `initialScreen` route Calendar uses.

`locationShortcutGuard.test.js` pins both wirings and both locales' strings.

14 Dec runtime check: the picker loads its entries once on mount, so a newly
created place would not have appeared. The picker is now remounted after a
create, and the verification run confirmed the new name is shown in the form.
The same run confirmed the weekday on the date field, the temporary location
holding a plain string, the "Add details" link resolving to the module accent
rather than black, and a saved encounter appearing in the list with no warning.
