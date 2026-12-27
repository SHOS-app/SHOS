// encounterRatingHelper.js — 27 Dec 2026 "same as last time" quick-fill.
// Rating stays a per-encounter fact (owner decision), but repeating the same
// 0–100 pick on every meeting with the same person is tedious. This derives
// the last rating for the primary attendee, excluding the record being edited.
export function lastRatingForEncounter(encounters = [], attendeeIds = [], excludeId = null) {
  const primary = (attendeeIds || [])[0] || null;
  const rated = (encounters || []).filter((e) =>
    e && e.id !== excludeId && e.enjoymentRating !== "" && e.enjoymentRating != null &&
    (!primary || (e.attendeeIds || []).includes(primary))
  );
  if (rated.length === 0) return null;
  // Most recent by stored wall-clock date; ties keep repository order.
  const sorted = rated.slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  return sorted[0].enjoymentRating;
}
