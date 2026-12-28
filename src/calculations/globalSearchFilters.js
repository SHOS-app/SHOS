// globalSearchFilters.js — 28 Dec 2026
// Pure rules for the shopping-style Filter & Sort menu in Global Search.
// One owner so the menu, result list and guard tests cannot drift.
//
// Privacy: kink, person and age filter OPTIONS are suppressed under Anonymise
// (the passive vocabulary must not be advertised on a screen handed to someone
// else), while typed search still works exactly as before.

export const SEARCH_TYPE_ORDER = ["contact", "encounter", "medication", "test", "clinicVisit", "symptomLog", "vaccination", "measurement", "cycle", "contraception", "pregnancy"];
export const SEARCH_TYPE_PLURAL = {
  contact: "Contacts", encounter: "Encounters", medication: "Medications",
  test: "Tests", clinicVisit: "Clinic Visits", symptomLog: "Symptom Log",
  vaccination: "Vaccinations", measurement: "Measurements", cycle: "Cycle",
  contraception: "Contraception", pregnancy: "Pregnancy",
};

export const SEARCH_SORT_OPTIONS = [
  { key: "chronological", label: "Most recent" },
  { key: "alphabetical", label: "A–Z" },
  { key: "oldest", label: "Oldest first" },
];

export const SEARCH_DATE_PRESETS = [
  { key: "any", label: "Any date", days: null },
  { key: "7d", label: "Last 7 days", days: 7 },
  { key: "30d", label: "Last 30 days", days: 30 },
  { key: "90d", label: "Last 90 days", days: 90 },
  { key: "365d", label: "Last year", days: 365 },
];

export const SEARCH_AGE_BANDS = [
  { key: "any", label: "Any age", min: 0, max: 200 },
  { key: "under25", label: "Under 25", min: 0, max: 24 },
  { key: "25to34", label: "25–34", min: 25, max: 34 },
  { key: "35to44", label: "35–44", min: 35, max: 44 },
  { key: "45plus", label: "45+", min: 45, max: 200 },
];

export const DEFAULT_SEARCH_FILTERS = {
  query: "",
  kinkIds: [],
  personIds: [],
  types: [],
  ageBand: "any",
  datePreset: "any",
  dateFrom: "",
  dateTo: "",
  sortMode: "chronological",
};

export function capResultsPerType(sorted, limit = 30) {
  const counts = {};
  return sorted.filter((r) => {
    const n = counts[r.type] || 0;
    if (n >= limit) return false;
    counts[r.type] = n + 1;
    return true;
  });
}

/** Options actually present in the current index, for the filter menu. */
export function buildFilterOptions(index) {
  const kinks = new Map();
  const persons = new Map();
  const types = new Set();
  (index || []).forEach((r) => {
    types.add(r.type);
    (r.kinkPairs || []).forEach((k) => { if (k.id && k.name) kinks.set(k.id, k.name); });
    (r.personIds || []).forEach((id, i) => {
      const name = r.personNames?.[i];
      if (id && name) persons.set(id, name);
    });
  });
  return {
    kinks: [...kinks.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
    persons: [...persons.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
    types: SEARCH_TYPE_ORDER.filter((t) => types.has(t)).map((t) => ({ id: t, name: SEARCH_TYPE_PLURAL[t] })),
  };
}

// One date concept, one active control. Presets and From/To are mutually
// exclusive views of the same Date filter: choosing a preset clears the custom
// bounds, and typing a bound clears the preset. Without the second half, a
// preset chip's cutoff silently stayed applied while no chip looked selected —
// two entries for the same concept that disagreed with each other.
export function patchDateFilter(filters, patch) {
  const next = { ...filters, ...patch };
  if (patch.datePreset !== undefined) {
    next.dateFrom = "";
    next.dateTo = "";
  } else if (patch.dateFrom !== undefined || patch.dateTo !== undefined) {
    next.datePreset = "any";
  }
  return next;
}

export function activeFilterCount(filters) {
  let n = 0;
  if (filters.kinkIds?.length) n += 1;
  if (filters.personIds?.length) n += 1;
  if (filters.types?.length) n += 1;
  if (filters.ageBand && filters.ageBand !== "any") n += 1;
  if ((filters.datePreset && filters.datePreset !== "any") || filters.dateFrom || filters.dateTo) n += 1;
  return n;
}

function matchesAgeBand(row, bandKey) {
  if (!bandKey || bandKey === "any") return true;
  const band = SEARCH_AGE_BANDS.find((b) => b.key === bandKey);
  if (!band) return true;
  // Age applies to Contact rows only; other record types have no person age.
  if (row.type !== "contact") return false;
  const age = Number(row.age);
  if (!Number.isFinite(age)) return false;
  return age >= band.min && age <= band.max;
}

function presetCutoff(presetKey, nowMs) {
  const preset = SEARCH_DATE_PRESETS.find((p) => p.key === presetKey);
  return preset?.days ? new Date(nowMs - preset.days * 86400000) : null;
}

function matchesDate(row, { datePreset, dateFrom, dateTo }, nowMs) {
  if (!row.date) return false; // undated rows cannot satisfy a date restriction
  const d = new Date(row.date);
  if (Number.isNaN(d.getTime())) return false;
  const cutoff = presetCutoff(datePreset, nowMs);
  if (cutoff && d < cutoff) return false;
  if (dateFrom && d < new Date(`${dateFrom}T00:00:00`)) return false;
  if (dateTo && d > new Date(`${dateTo}T23:59:59.999`)) return false;
  return true;
}

/** Pure filter + sort pipeline used by GlobalSearchScreen. */
export function applyGlobalSearchFilters(index, filters, { fuzzyIncludes, nowMs = Date.now() } = {}) {
  if (!index) return [];
  const {
    query = "", kinkIds = [], personIds = [], types = [],
    ageBand = "any", datePreset = "any", dateFrom = "", dateTo = "",
    sortMode = "chronological",
  } = filters || {};
  const q = String(query || "").trim();
  const hasQuery = q.length > 0;
  const hasFilter = activeFilterCount(filters) > 0;
  if (!hasQuery && !hasFilter) return [];
  const restrictDate = (datePreset && datePreset !== "any") || dateFrom || dateTo;

  const matched = index.filter((r) => {
    if (hasQuery && !(fuzzyIncludes ? fuzzyIncludes(r.searchText, q) : String(r.searchText || "").toLowerCase().includes(q.toLowerCase()))) return false;
    if (kinkIds.length && !(r.kinkPairs || []).some((k) => kinkIds.includes(k.id))) return false;
    if (personIds.length && !(r.personIds || []).some((id) => personIds.includes(id))) return false;
    if (types.length && !types.includes(r.type)) return false;
    if (!matchesAgeBand(r, ageBand)) return false;
    if (restrictDate && !matchesDate(r, { datePreset, dateFrom, dateTo }, nowMs)) return false;
    return true;
  });

  const sorted = [...matched].sort((a, b) => {
    if (sortMode === "alphabetical") return String(a.title).localeCompare(String(b.title));
    // chronological / oldest: undated rows sort last honestly, never guessed.
    if (!a.date && !b.date) return 0;
    if (!a.date) return 1;
    if (!b.date) return -1;
    const delta = new Date(b.date) - new Date(a.date);
    return sortMode === "oldest" ? -delta : delta;
  });
  return capResultsPerType(sorted);
}
