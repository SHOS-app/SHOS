# Owner fixes — 11 Dec 2026

## Encounters
- **Temporary location** used `onChange={set("temporaryLocation")}` on a raw
  `<input>`. `set(key)` stores exactly what it is given, so the whole
  InputEvent landed in the field: the box showed "[object Object]", could not
  be edited, and the event object rode into the saved encounter. Backup
  export then failed with `structuredClone ... InputEvent object could not be
  cloned`. The value is now extracted at the input boundary; this also
  resolves that export failure.
- **Kink "Add details"/"Hide details"** used `T.contactsTeal`, a token that
  does not exist in the Encounters theme. The colour fell back to the page
  default and read as black-on-black in dark mode. Now `T.encountersPink`,
  which is defined in both themes. The same stale token in the attendee
  initials tile was corrected too.
- **Derived "No barrier method" chip** had no line-height/flex alignment, so
  its text sat slightly low in the dashed button. Now centred like its
  sibling chips.
- **Contraceptive failure and aftercare** moved from Basics to the
  Activity & protection tab's Protection & medication card, as asked. Same
  fields and same stored shape.

## Contacts sorts
Four named chips, each toggling on a second tap: A–Z/Z–A; Last encounter/
First encounter (both from real encounter dates via the derived summary);
Newest contact/Oldest contact (when the record was entered, `createdAt`,
which may have no encounter at all); Incomplete (mandatory gaps first, then
a named set of key-but-optional gaps, then overall completeness). The
"Incomplete" warning badge itself is unchanged — it still means mandatory
fields only, so an intentionally sparse but acknowledged record is not
nagged.

## Testing list
Same-day, same-organism **positive** results at different sites now render
as one row — "Positive — oral, anal" — with a "Show individual results"
toggle that reveals the original records. This is display-only: nothing is
merged in `TestingRepository`, every record stays independently tappable,
editable and deletable, and select mode stays one checkbox per record.
Pending results, negatives, different days and different organisms are
never grouped. See `src/calculations/testingResultGrouping.js`.

Guards: `ownerFixes11DecGuard.test.js`, `ownerSort11DecGuard.test.js`,
`testingResultGrouping.test.js`.
