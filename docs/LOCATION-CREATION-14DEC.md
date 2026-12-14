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
