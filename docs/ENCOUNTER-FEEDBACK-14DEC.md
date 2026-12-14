# Encounter feedback — 14 Dec 2026

- **Encounter type:** added "Quickie". Choosing "Other" reveals a free-text
  "Describe the encounter type" field, stored in the existing record shape and
  shown on the encounter card in place of the bare word "Other".
- **Date & time picker:** the label now shows the weekday before a date is
  chosen ("Today, Sunday") and updates as the picker value changes. The native
  datetime-local dialog has no weekday of its own, so the label is where it
  appears.
- **Loads:** with sites selected for both me and my partner, the form shows
  "At least N from the sites selected above" and a "Use N" link. It is a
  minimum, not an exact count, and never overwrites an entered number.
- **`encounterLoads.js`** owns the minimum calculation; "Didn't happen" is not
  a site. Guards in `encounterFeedbackGuard.test.js`.
- **Time zone:** Settings → Preferences now has one "Use this device's clock
  automatically" switch, on by default. With it on, record forms show a short
  note instead of a per-page override. With it off, the override returns. A
  stored `tzAuto` flag preserves the automatic choice across saves — previously
  the numeric offset was written and the checkbox came back unticked.

The two additive encounter defaults were also added to all 18 rows of the
frozen legacy seed snapshot in `seedDivergence.js`. Without that, every seeded
encounter diverged from the snapshot and Clear Sample Data treated demo records
as the user's own — a real regression the gate caught.
