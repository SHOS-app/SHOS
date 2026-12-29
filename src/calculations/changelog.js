// changelog.js — one owner for the plain-English "What's new" list shown in Settings → About
// and mirrored into public/changelog.json for the web/share page.
// changelogGuard.test.js asserts the two stay in step.
export const APP_CHANGELOG = {
  "date": "2026-12-29",
  "version": "0.3.0",
  "items": [
    "Early medication doses now cancel that day's reminder, and logging one due dose withdraws it from the notification.",
    "Locations has one editor with Save/Cancel, linked encounters and clinic visits, type filters, an Untyped filter, and no duplicate place types.",
    "Global Search now has a Filter & Sort menu: kinks, date range, people, age, record type, and Most recent / A–Z / Oldest first.",
    "You can backdate a dose for all daily meds at once or one medication at a time.",
    "Dark mode Save/Add buttons are green and legible; active dots are colour-blind safe; more buttons have comfortable tap targets.",
    "Storage safety: a failed save no longer shows a record that wasn't saved, expired Trash is cleaned up, and you get a warning before storage fills.",
    "Your chosen backup folder is remembered, so Android stops asking for access on every export.",
    "Saving now explains what actually went wrong, offers a saved-data check and reload, and never says a dose was logged unless it was saved.",
    "Long Encounter and Testing lists load a choice of 20/40/80/160 cards at a time with Show more / Show less, while totals, search, statistics and bulk actions still cover every record.",
    "When a list is cut mid-month, the month label now shows \"(continued)\" so the page break is honest.",
    "Developer tools sit behind an Advanced / diagnostics section, and the in-app Guide, FAQ and troubleshooting are easier to find.",
    "Bug-report details now show the real app version, and download/share links point to the current private beta APK."
  ]
};
