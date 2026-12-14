# Registry picker consolidation — 14 Dec 2026

## What changed

Contacts, Encounters, MyProfile and Testing each defined a `RegistryTagPicker`
with the same bug-prone logic: loading entries, fuzzy suggestions, comma
splitting, synonym resolution, "did you mean?" prompts, role cycling and
set-all. Fixes were repeatedly applied four times because of that duplication.

That logic now lives once in `src/components/useRegistryPicker.js`. Each module
keeps a thin `RegistryTagPicker` wrapper for its own presentation — accent
colour, copy and which affordances it shows — and passes flags for the small
behaviour differences (`extractRole`, `sortByUsageFlag`, `suggestClosest`,
`normalizeInput`, `onEmptyCommit`).

`registryPickerConsolidationGuard.test.js` checks that the four wrappers stay
thin and use the hook, and that the module accents remain local.

## Why consolidation was approved

It is the prerequisite the appropriateness review set for any quick-capture
work. Quick-capture itself remains **deferred**: there is no evidence users
want to type sentences, and the shared pickers already cover capture.

## Not changed

No new UI, no new strings, no data model or backup changes. The four pickers
look and behave the same; only the duplicated implementation was removed.
