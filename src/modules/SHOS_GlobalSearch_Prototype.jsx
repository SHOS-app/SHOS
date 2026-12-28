import React, { useState, useMemo, useEffect } from "react";
import { MagnifyingGlassIcon as Search, XIcon as X, UsersIcon as Users, PulseIcon as Activity, PillIcon as Pill, CaretRightIcon as ChevronRight, TestTubeIcon as TestTube, StethoscopeIcon as Stethoscope, ThermometerIcon as Thermometer, SyringeIcon as Syringe, RulerIcon as Ruler, DropIcon as Drop, ShieldIcon as Shield, BabyIcon as Baby } from "@phosphor-icons/react";
import { ContactRepository } from "../repositories/contactRepository";
import { MedicationRepository } from "../repositories/medicationRepository";
import { EncounterRepository } from "../repositories/encounterRepository";
import { TestingRepository } from "../repositories/testingRepository";
import { ClinicVisitsRepository } from "../repositories/clinicVisitsRepository";
import { SymptomLogRepository } from "../repositories/symptomLogRepository";
import { VaccinationRepository } from "../repositories/vaccinationRepository";
// ADDED 16 Sep 2026 — real gap found in a consistency-audit round:
// Measurements and Menstrual Health (Cycle/Contraception/Pregnancy)
// were the only two record-bearing modules never wired into Global
// Search at all — this file's own header comment already documents
// keeping search coverage "honest against actual app state," which
// this silently violated once both modules shipped.
import { MeasurementRepository } from "../repositories/measurementRepository";
import { MenstrualCycleRepository } from "../repositories/menstrualCycleRepository";
import { ContraceptionRepository } from "../repositories/contraceptionRepository";
import { PregnancyRepository } from "../repositories/pregnancyRepository";
import { formatRelativeDate } from "../calculations/encounterCalculations";
import { getVaccinationDate } from "../calculations/vaccinationCalculations";
import { useDarkModePreference } from "../calculations/darkModePreference";
import { NEUTRAL_DARK as DARK } from "../calculations/designTokens";
// ADDED — real bug found in the user's own testing: kinks were never
// indexed in Global Search at all — searching "fisting" found nothing,
// even for a Contact/Encounter that genuinely had it recorded.
import { KinkRegistry } from "../registries/kinkRegistry";
// ADDED — real ask: typo-tolerant fuzzy matching, since plain
// substring matching (what this had before) only handled case, not
// misspellings.
import { fuzzyIncludes } from "../calculations/fuzzyMatch";
// CHANGED 20 Aug 2026 — real design-unification pass: this module had
// no shared theme object at all (every other module has a LIGHT/T
// constant built from these same values) — raw hex was typed directly
// into each style prop instead. Brought in line with the rest of the
// app's pattern, reading from the shared designTokens.js source of
// truth. Also fixes a real bug found in the process: medication's
// result-badge color here was #3B82F6, a different, lighter blue than
// Medication Dashboard's own accent (ACCENTS.medication, #3D63C9) —
// same drift App.jsx's nav tab/quick-add button had.
import { NEUTRAL, ACCENTS, ACCENT_TEXT_SAFE, DARK_TEXT_SAFE, FONT_FAMILY, RADIUS, TYPE } from "../calculations/designTokens";
import {
  capResultsPerType, buildFilterOptions, applyGlobalSearchFilters, activeFilterCount,
  SEARCH_TYPE_ORDER, SEARCH_TYPE_PLURAL, SEARCH_SORT_OPTIONS, SEARCH_DATE_PRESETS,
  SEARCH_AGE_BANDS, DEFAULT_SEARCH_FILTERS,
} from "../calculations/globalSearchFilters";
// Keep existing public exports so guard tests importing from this module stay valid.
export { capResultsPerType };
import { AppPreferencesRepository } from "../repositories/appPreferencesRepository";
import { useEscapeToClose } from "../components/useEscapeToClose";
import { useAnonymiseMode, contactName, contactSearchText } from "../calculations/anonymiseDisplay";
import { useTranslation } from "../i18n/index.js";
// FIXED 1 Sep 2026 — real ask: "global search nav breaks as soon as
// first letter typed." Root cause: the sort-toggle row (added 26 Aug
// 2026) referenced `radius.full` but this module never defined or
// imported a `radius` constant at all — a real ReferenceError, not a
// data issue, that only threw once there were actual results to
// render the sort toggle for (query non-empty AND results.length > 0),
// which is exactly "as soon as the first letter typed" for anything
// that matches. Same `radius = RADIUS` alias every other module uses.
const radius = RADIUS;

// ADDED 19 Aug 2026 — Global Search, one of the user's two joint-top
// priority items (alongside Settings) from the FULL VERIFIED AUDIT's
// "bigger builds" list. Doc 1 scopes this to: Contacts · Episodes
// [PLANNED] · Medications · Tests · Activities · Symptoms.
//
// Episodes isn't built — Clinical Episode is still an open, undecided
// architecture question in Notion itself, not just an app gap, so
// there's nothing real to search yet.
//
// UPDATED 19 Aug 2026 — "Symptoms" IS now its own real result type:
// Symptom Log (Notion's Symptoms Tracker) exists as a real dated-
// occurrence module now, distinct from the Symptom Registry tag
// vocabulary already searchable as part of whichever Encounter/Clinic
// Visit record it's attached to. Doc 1's own "Symptoms" listing is
// satisfied for real now, not worked around.
//
// Clinic Visits is included even though Doc 1 (written before that
// module existed) doesn't list it — it's a real, built module now, and
// the project's own standing practice is to keep search coverage
// honest against actual app state rather than a doc written earlier.
const RESULT_META = {
  contact: { label: "Contact", icon: Users, color: ACCENTS.contacts, tab: "contacts" },
  encounter: { label: "Encounter", icon: Activity, color: ACCENTS.encounters, tab: "activity" },
  medication: { label: "Medication", icon: Pill, color: ACCENTS.medication, tab: "medication" },
  test: { label: "Test", icon: TestTube, color: ACCENTS.healthcare, tab: "healthcare", subTab: "testing" },
  clinicVisit: { label: "Clinic Visit", icon: Stethoscope, color: ACCENTS.healthcare, tab: "healthcare", subTab: "clinicVisits" },
  symptomLog: { label: "Symptom Log", icon: Thermometer, color: ACCENTS.healthcare, tab: "healthcare", subTab: "symptomLog" },
  vaccination: { label: "Vaccination", icon: Syringe, color: ACCENTS.healthcare, tab: "healthcare", subTab: "vaccinations" },
  // ADDED 16 Sep 2026 — closing the real Global Search coverage gap.
  // All three menstrual-health record types share one subTab
  // ("menstrualHealth") — MenstrualHealthModule resolves which of its
  // own Cycle/Contraception/Pregnancy tabs to open from the record id's
  // own prefix (see its own tabForRecordId(), reused here as-is), so
  // no separate subTab per type is needed the way Healthcare's other
  // sub-modules need one each.
  measurement: { label: "Measurement", icon: Ruler, color: ACCENTS.healthcare, tab: "healthcare", subTab: "measurements" },
  cycle: { label: "Cycle", icon: Drop, color: ACCENTS.healthcare, tab: "healthcare", subTab: "menstrualHealth" },
  contraception: { label: "Contraception", icon: Shield, color: ACCENTS.healthcare, tab: "healthcare", subTab: "menstrualHealth" },
  pregnancy: { label: "Pregnancy", icon: Baby, color: ACCENTS.healthcare, tab: "healthcare", subTab: "menstrualHealth" },
};

// FIXED 26 Dec (second pass): a single global 30-result cap applied BEFORE
// grouping by type could erase an entire type from the results. In
// chronological mode undated Contacts and Medications sort last, so any query
// or kink chip matching >30 dated Encounters/Visits returned NO Contacts at
// all — exactly the "find who" half of kink search. Cap per type instead,
// preserving the sorted order within each type.
// Builds the full unfiltered index once per screen-open — the whole
// app's data is small enough (single user, not thousands of rows) that
// filtering client-side on every keystroke is simpler and fast enough,
// same "don't over-engineer for a single-user app" judgment already
// applied elsewhere in this project (e.g. the ID scheme staying
// human-readable rather than moving to UUIDs).
  // Exported as a pure seam for globalSearchKinkGuard.test.js: the index build
  // is real data work, and a test against the real repositories catches shape
  // drift that a source-text guard cannot see.
  export async function buildIndex(anonymise = false) {
  const results = [];

  // CHANGED — Phase 2 encryption groundwork: KinkRegistry is now async
  // — this loop was a plain .forEach(), which can't await inside it
  // (an unawaited async call here would let the loop finish, and this
  // whole function return, before a kink name was ever resolved).
  // Converted to for...of, same fix already applied to the Encounters
  // loop below for its own attendeeNames resolution.
  for (const c of (await ContactRepository.getAll()).filter((c) => !c.isArchived)) {
    // CHANGED 4 Sep 2026 — real ask, from a real device report: a
    // kink-term search (e.g. "piss") was pulling records that never
    // actually mention it — the free-text grab-bag below (phone/
    // snapchat/city/notes) is where those false positives were
    // actually coming from, not a data bug. Narrowed to identity
    // (name/nickname) + kink tags only, so a kink search only ever
    // matches an actual kink tag or a real name, nothing incidental.
    // ALSO real: this used to resolve `limits` (things a Contact has
    // explicitly said they WON'T do) into the same search text as
    // `statedKinks` — meaning searching a kink could surface someone
    // as if they were into it when the truth on file is the opposite.
    // Limits are deliberately excluded now; only real stated interest
    // makes a Contact findable by that kink.
    const kinkPairs = (await Promise.all(c.statedKinks.map((sel) => KinkRegistry.getById(sel.kinkId))))
      .filter(Boolean).map((k) => ({ id: k.id, name: k.name }));
    const kinkNames = kinkPairs.map((k) => k.name);
    // FIXED 28 Sep 2026 — Anonymise mode reaches Global Search for the first
    // time. This was the single worst gap in the 28 Sep security review: the
    // real name went into `searchText`, so a contact was FINDABLE BY REAL NAME
    // while masking was on. That defeats the feature rather than merely leaking
    // it on one screen, and it is the reason the review rated this the top
    // finding. The displayed title and city are masked too, so the row is
    // consistent with the Contacts card rather than half-masked.
    const searchText = [contactSearchText(c, anonymise), ...kinkNames].filter(Boolean).join(" ");
    results.push({
      type: "contact", id: c.id,
      title: contactName(c, anonymise),
      subtitle: anonymise ? "" : (c.city || ""),
      kinkPairs,
      searchText,
      // 28 Dec — filter-menu fields for Persons and Ages (hidden from the
      // menu under Anonymise, but present for typed-search parity).
      personIds: [c.id],
      personNames: anonymise ? [""] : [contactName(c, false)],
      age: anonymise ? null : (Number.isFinite(Number(c.age)) ? Number(c.age) : null),
      // ADDED 26 Aug 2026 — real ask: chronological sort/grouping.
      // Contacts have no natural "date" the way an Activity or Test
      // does — createdAt (when added to SHOS) is the closest honest
      // equivalent, not a record of anything that actually happened.
      date: c.createdAt || null,
    });
  }

  (await MedicationRepository.getAll()).filter((m) => !m.isArchived).forEach((m) => {
    const searchText = [m.name, m.medicationType, m.usualSupplier, m.route].join(" ");
    results.push({
      type: "medication", id: m.id,
      title: m.name || "Unnamed medication",
      subtitle: m.medicationType || m.route || "",
      searchText,
      // No natural date field exists on Medication at all — honestly
      // null rather than guessing at one.
      date: null,
    });
  });

  for (const e of (await EncounterRepository.getAll()).filter((e) => !e.isArchived)) {
    // CHANGED 4 Sep 2026 — same real fix as Contacts above: narrowed
    // to attendee names + kink tags actually recorded on the
    // encounter, dropped title/encounterType/notes as searchable
    // fields — those free-text fields were the real source of a kink
    // search ("piss") pulling records that never mention it.
    // Attendee names are a genuinely new match field here (Global
    // Search never resolved attendeeIds to names before this).
    // FIXED 28 Sep 2026 — attendee names were resolved to their real values
    // and indexed, so an Encounter was findable by typing a contact's real
    // name while Anonymise mode was on. Same defect as the contact result
    // above, on the other record type.
    const attendeeNames = anonymise ? [] : (await Promise.all((e.attendeeIds || []).map(async (id) => {
      const contact = await ContactRepository.getById(id);
      return contact?.nickname || contact?.name;
    }))).filter(Boolean);
    // FIXED 26 Dec (second pass): encounters can carry kinks in either
    // kinksInvolved OR activityDetails[].kinkId (see encounterRepository and
    // sessionTally). Indexing only kinksInvolved silently missed encounters
    // whose kinks live in the activity breakdown. Dedupe by id before resolve.
    const kinkIds = [
      ...(e.kinksInvolved || []).map((sel) => (typeof sel === "string" ? sel : sel?.kinkId)),
      ...(e.activityDetails || []).map((d) => d?.kinkId),
    ].filter(Boolean);
    const kinkPairs = (await Promise.all([...new Set(kinkIds)].map((id) => KinkRegistry.getById(id))))
      .filter(Boolean).map((k) => ({ id: k.id, name: k.name }));
    const kinkNames = kinkPairs.map((k) => k.name);
    const searchText = [...attendeeNames, ...kinkNames].join(" ");
    results.push({
      type: "encounter", id: e.id,
      title: e.title || e.encounterType || "Encounter",
      subtitle: e.date ? formatRelativeDate(e.date) : "",
      // ADDED 26 Dec 2026 (owner feedback): "search by kinks / find who,
      // when, encounters linked". Attendee names give WHO on the encounter
      // row, subtitle gives WHEN, and kinkPairs names WHAT matched. Both
      // attendee names and the title stay masked under Anonymise mode.
      detail: attendeeNames.join(", "),
      kinkPairs,
      searchText,
      personIds: e.attendeeIds || [],
      personNames: anonymise ? [] : attendeeNames,
      date: e.date || null,
    });
  }

  (await TestingRepository.getAll()).filter((t) => !t.isArchived).forEach((t) => {
    const searchText = [t.title, ...(t.testingFor || []), t.trackingInfo, t.kitCodePk, t.kitCodeSk, t.kitAccessKey].join(" ");
    results.push({
      type: "test", id: t.id,
      title: t.title || (t.testingFor || []).join("/") || "Test",
      subtitle: t.date ? formatRelativeDate(t.date) : "",
      searchText,
      date: t.date || null,
    });
  });

  (await ClinicVisitsRepository.getAll()).filter((v) => !v.isArchived).forEach((v) => {
    const searchText = [v.title, v.clinician, ...(v.reasonForVisit || []), v.clinicalNotes].join(" ");
    results.push({
      type: "clinicVisit", id: v.id,
      title: v.title || (v.reasonForVisit || []).join("/") || "Clinic visit",
      subtitle: v.date ? formatRelativeDate(v.date) : "",
      searchText,
      date: v.date || null,
    });
  });

  // ADDED 19 Aug 2026 — Symptom Log, added the same session it was
  // built, immediately (not after a session-long gap the way Testing's
  // own backup omission was caught once already this project).
  (await SymptomLogRepository.getAll()).filter((e) => !e.isArchived).forEach((e) => {
    const searchText = [e.title, e.notes].join(" ");
    results.push({
      type: "symptomLog", id: e.id,
      title: e.title || "Symptom entry",
      subtitle: e.dateStarted ? formatRelativeDate(e.dateStarted) : "",
      searchText,
      date: e.dateStarted || null,
    });
  });

    (await VaccinationRepository.getAll()).filter((v) => !v.isArchived).forEach((v) => {
      const searchText = [v.title, v.vaccine, v.provider, v.notes].join(" ");
      // FIXED 30 Sep 2026 (t034) - derive the date rather than reading
      // `v.date`, which the dose-series work stopped maintaining. It affected
      // BOTH fields here: the subtitle showed nothing at all for a record with
      // no top-level date, and the `date` field is what the result list sorts
      // by, so such a record also sorted into an arbitrary position.
      const when = getVaccinationDate(v);
      results.push({
        type: "vaccination", id: v.id,
        title: v.title || v.vaccine || "Vaccination",
        subtitle: when ? formatRelativeDate(when) : "",
        searchText,
        date: when,
    });
  });

  // ADDED 16 Sep 2026 — closing the real coverage gap named above.
  (await MeasurementRepository.getAll()).filter((m) => !m.isArchived).forEach((m) => {
    const searchText = [m.type, m.note].join(" ");
    results.push({
      type: "measurement", id: m.id,
      title: m.type || "Measurement",
      subtitle: m.date ? formatRelativeDate(m.date) : "",
      searchText,
      date: m.date || null,
    });
  });

  // FIXED 27 Sep 2026 - Global Search was the ONLY surface in the app that
  // ignored the "Track menstrual & contraception health" preference. Every
  // other consumer checks it: Healthcare's sub-tab pill, Home's dashboard
  // block / rings / quick-add, Clinic Card, and the Clinic Card PDF.
  //
  // The consequence was not just untidy. With the feature off - the default
  // on a fresh install - searching "flow", "Depot" or "pregnancy" still
  // returned those records, including a `sensitive` masked pregnancy entry
  // whose existence and date the module itself goes to some length to hide.
  // Tapping such a result navigated into a sub-tab whose own pill had never
  // been rendered, so the user arrived with no highlighted tab and no
  // obvious way back.
  //
  // Read inside buildIndex rather than passed in, so those three record
  // types never enter the result set at all - the same respect for the
  // toggle that the rest of the app already shows.
  const menstrualTrackingEnabled = (await AppPreferencesRepository.getPreferences()).menstrualTrackingEnabled;
  if (menstrualTrackingEnabled) {
  (await MenstrualCycleRepository.getAll()).filter((c) => !c.isArchived).forEach((c) => {
      const searchText = [c.flow, c.notes].join(" ");
      results.push({
        type: "cycle", id: c.id,
        title: c.flow ? `${c.flow} flow` : "Cycle",
        subtitle: c.startDate ? formatRelativeDate(c.startDate) : "",
        searchText,
        date: c.startDate || null,
      });
    });
  
    (await ContraceptionRepository.getAll()).filter((e) => !e.isArchived).forEach((e) => {
      const searchText = [e.method, e.formulation, e.notes].join(" ");
      results.push({
        type: "contraception", id: e.id,
        title: e.method || "Contraception",
        subtitle: e.startDate ? formatRelativeDate(e.startDate) : "",
        searchText,
        date: e.startDate || null,
      });
    });
  
    // A `sensitive` pregnancy entry is masked behind a per-session "tap
    // to reveal" in Menstrual Health's own list/detail views (ephemeral
    // component state, never persisted, so it can't be resolved here) —
    // showing its real status/notes in a search result would defeat that
    // masking. Matches the module's own masked summaryLabel() exactly:
    // a generic placeholder, findable by browsing but not by its content.
    (await PregnancyRepository.getAll()).filter((p) => !p.isArchived).forEach((p) => {
      const masked = !!p.sensitive;
      const searchText = masked ? "pregnancy" : [p.testResult, p.status, p.notes].join(" ");
      results.push({
        type: "pregnancy", id: p.id,
        title: masked ? "Tap to reveal" : (p.status || p.testResult || "Pregnancy test"),
        subtitle: p.testDate ? formatRelativeDate(p.testDate) : "",
        searchText,
        date: p.testDate || null,
      });
    });
  }


  return results;
}

function ResultRow({ result, onSelect, query, activeKinkName }) {
  const [darkMode] = useDarkModePreference();
  const T = darkMode ? DARK : NEUTRAL;

  const meta = RESULT_META[result.type];
  const Icon = meta.icon;
  // Show the kink that actually matched, not just the record type and date:
  // a kink search used to return rows with no visible sign of which kink
  // linked them, so "who / when / which encounter" required opening each row.
  const q = query.trim();
  const matchedKink = q ? (result.kinkPairs || []).find((k) => fuzzyIncludes(k.name, q))?.name : null;
  const kinkLabel = activeKinkName || matchedKink;
  const parts = [meta.label];
  if (kinkLabel) parts.push(kinkLabel);
  if (result.detail) parts.push(result.detail);
  if (result.subtitle) parts.push(result.subtitle);
  return (
    <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); } }} onClick={() => onSelect(result)}
      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", borderBottom: `1px solid ${T.border}`, cursor: "pointer", minHeight: 44, background: T.surface }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
        <div style={{ width: 34, height: 34, borderRadius: 999, background: `${meta.color}1A`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon size={16} color={meta.color} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: T.textPrimary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{result.title}</div>
          <div style={{ fontSize: 11, color: T.textSecondary }}>{parts.join(" · ")}</div>
        </div>
      </div>
      <ChevronRight size={16} color={T.textDisabled} style={{ flexShrink: 0 }} />
    </div>
  );
}

// onNavigate(tabKey, recordId, subTab) — switches App.jsx's active tab
// and, for every module with its own detail screen (Contacts, Activity,
// Testing, Clinic Visits, Symptom Log, Vaccinations), deep-links
// straight into that exact record via the shared openRecordId
// mechanism — not just the list it lives in. Medication is the one
// honest exception: it has no separate detail screen at all, so its
// result uses scroll-to + a neutral highlight within the dashboard
// instead, a real and disclosed limit rather than a silent gap.
// FIXED 10 Sep 2026 — real ESLint finding: these were defined inside
// the component body, so the useMemo below that depends on them was
// silently getting a NEW array/object identity every render — its own
// memoization was a no-op, recomputing on every render regardless of
// whether `results` actually changed. Hoisted to module scope (pure
// literals, no dependency on props/state) so the memo is real again.
const TYPE_ORDER = SEARCH_TYPE_ORDER;
const TYPE_PLURAL = SEARCH_TYPE_PLURAL;

// initialQuery / initialSortMode (ADDED 28 Sep 2026, Phase 2b) restore a
// previous search when the screen is reopened from a record that a result
// opened — see App.jsx's own searchReturn comment. They are read as useState
// initialisers, which is only correct because this screen is rendered
// conditionally and therefore genuinely remounts on every open. That is a
// real coupling, stated here so the next person to make this screen
// always-mounted knows these two props would silently stop working.
export default function GlobalSearchScreen({ onClose, onNavigate, initialQuery = "", initialSortMode }) {
  const { t: tr } = useTranslation();
  const [darkMode] = useDarkModePreference();
  const T = darkMode ? DARK : NEUTRAL;
  // No container-level focus() here on purpose: the search input below
  // already carries autoFocus, which is the behaviour that actually
  // matters for this screen — a keyboard user should be able to start
  // typing immediately. A mount-once focus() on the overlay container
  // (as the other 19 Settings sub-screens use) would fight that and pull
  // focus back off the field on every open.

  // 28 Dec 2026 — shopping-style Filter & Sort menu replaces the permanently
  // visible kink chip row. One state object owns every filter and the sort;
  // pure rules live in globalSearchFilters.js.
  const [filters, setFilters] = useState({
    ...DEFAULT_SEARCH_FILTERS,
    query: initialQuery,
    sortMode: initialSortMode === "alphabetical" ? "alphabetical" : "chronological",
  });
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  // Escape closes the expanded filter sheet first, then the search overlay.
  useEscapeToClose(() => { if (showFilterMenu) setShowFilterMenu(false); else onClose(); });
  const query = filters.query;
  const sortMode = filters.sortMode;
  const setQuery = (q) => setFilters((f) => ({ ...f, query: q }));
  const patchFilters = (patch) => setFilters((f) => ({ ...f, ...patch }));
  const toggleIn = (key, id) => setFilters((f) => ({
    ...f, [key]: f[key].includes(id) ? f[key].filter((x) => x !== id) : [...f[key], id],
  }));
  const clearFilters = () => setFilters((f) => ({ ...DEFAULT_SEARCH_FILTERS, query: f.query, sortMode: f.sortMode }));
  // FIXED 28 Sep 2026 — real bug, and a bad one for a search screen.
  //
  // This used to be `useLoadedMemo(() => buildIndex(), [], [])`. The
  // fallback is an EMPTY ARRAY, which is indistinguishable from "we searched
  // everything and found nothing" — so anyone who opened Search and started
  // typing (which is what you open Search to do) got the confident answer
  // `No matches for "X"` for as long as the index took to build, and then had
  // the results silently appear underneath them. A false negative that
  // contradicts itself a moment later is worse than a slow screen: it teaches
  // someone that this app's search is unreliable.
  //
  // `null` is used as the not-yet-loaded value precisely because it CANNOT be
  // confused with a real empty index, so the "no matches" branch below is
  // now only reachable once a genuine search has actually run.
  //
  // Deliberately a plain useState/useEffect rather than a new variant of
  // useLoadedState: that hook is shared by ~100 call sites across the app and
  // has no notion of "loaded", and adding one there for the benefit of a
  // single caller is a much larger change than this one needs.
  const [index, setIndex] = useState(null);
  // FIXED 28 Sep 2026 — Anonymise mode, read here and threaded into the index
  // build. Masking only the DISPLAY would be half a fix: the real name has to
  // stay out of `searchText` too, or a contact remains findable by typing it.
  const anonymise = useAnonymiseMode();
  useEffect(() => {
    let cancelled = false;
    // Rebuilt when the flag flips, not just on mount, so toggling Anonymise mode
    // takes effect the next time Search is opened rather than only after a
    // relaunch.
    setIndex(null);
    (async () => {
      const built = await buildIndex(anonymise);
      if (!cancelled) setIndex(built);
    })();
    return () => { cancelled = true; };
  }, [anonymise]);
  const indexReady = index !== null;
  const options = useMemo(() => buildFilterOptions(index), [index]);
  const filterCount = activeFilterCount(filters);
  const hasCriteria = query.trim().length > 0 || filterCount > 0;
  const results = useMemo(
    () => applyGlobalSearchFilters(index, filters, { fuzzyIncludes }),
    [index, filters]
  );
  const activeKinkName = filters.kinkIds.length === 1
    ? (options.kinks.find((k) => k.id === filters.kinkIds[0])?.name || null)
    : null;

  // CHANGED 4 Sep 2026 — real ask: "group results by contact or
  // encounter. and then by chronology." Replaced date-bucket grouping
  // (Today/This week/etc., chronological-mode only) with grouping by
  // RESULT TYPE, always on — `results` is already sorted by the
  // active sortMode before this runs, so bucketing by type preserves
  // that order (most-recent-first or A-Z) within each group.
  const groupedResults = useMemo(() => {
    const buckets = {};
    results.forEach((r) => {
      (buckets[r.type] ||= []).push(r);
    });
    return TYPE_ORDER.filter((t) => buckets[t]?.length).map((t) => [TYPE_PLURAL[t], buckets[t]]);
  }, [results]);

  // CHANGED — real ask: "whatever I click should open that
  // card/record, not nav to the list with it in somewhere." Was
  // discarding result.id entirely, only ever switching tabs. Now
  // passes the real record id (and sub-tab, for Healthcare-domain
  // results) through to the real deep-link mechanism.
  const handleSelect = (result) => {
    const meta = RESULT_META[result.type];
    // The 4th argument (Phase 2b) is the search origin: the query and sort
    // that produced this result. App.jsx records it so the record can offer
    // a way back to these exact results. Every other caller of
    // onNavigate across the app omits it, which clears any earlier context —
    // see App.jsx's navigateToRecord comment for why that clearing is the
    // load-bearing half.
    onNavigate(meta.tab, result.id, meta.subTab, { query, sortMode });
    onClose();
  };

  // Active filter chips use the text-safe home fill (#007373) with white text
  // (5.68:1 in BOTH themes) — never a dark-resolved accent that brightens and
  // drops white text below 4.5:1 under dark/CVD palettes.
  const activeFill = ACCENT_TEXT_SAFE.home;
  const ChoiceChip = ({ active, label, onClick, ariaLabel }) => (
    <div onClick={onClick} role="button" tabIndex={0} aria-pressed={active} aria-label={ariaLabel || label}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }}
      style={{ display: "inline-flex", alignItems: "center", minHeight: 28, padding: "5px 10px", borderRadius: radius.full, fontSize: 12, fontWeight: 600, cursor: "pointer", border: `1px solid ${active ? activeFill : T.border}`, color: active ? "#FFFFFF" : T.textSecondary, background: active ? activeFill : "transparent", flexShrink: 0 }}>
      {label}
    </div>
  );
  const FilterSection = ({ title, children }) => (
    <div style={{ marginBottom: 14 }}>
      <div style={{ ...TYPE.sectionLabel, color: T.textSecondary, marginBottom: 6 }}>{title}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{children}</div>
    </div>
  );

  return (
    // role="dialog", not role="region": this is a modal overlay that
    // covers the app until dismissed, so dialog is the accurate role
    // (a modal legitimately sits outside the page's landmark structure,
    // unlike the non-modal content the 10 Sep region fix was for). The
    // "never inside any landmark" note that used to sit here justified
    // role="region" and is no longer the reason for this element.
    <div role="dialog" aria-label={tr("globalSearch.title", "Global Search")} style={{ position: "fixed", inset: 0, paddingTop: "env(safe-area-inset-top)", background: T.bg, zIndex: 200, display: "flex", justifyContent: "center", fontFamily: FONT_FAMILY }}>
      {/* ADDED — real report: same thin-border desktop-width-cap
          treatment already applied to Contacts/My Profile/Medication
          Dashboard, rolled out here for consistency. */}
      <div style={{ width: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 16, borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <Search size={18} color={T.textDisabled} style={{ flexShrink: 0 }} />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr("globalSearch.placeholder", "Search contacts, medications, activities, tests, and more...")}
          style={{ flex: 1, border: "none", fontSize: 15, background: "transparent", color: T.textPrimary, fontFamily: FONT_FAMILY }}
        />
        <X size={20} color={T.textSecondary} role="button" tabIndex={0} style={{ cursor: "pointer", flexShrink: 0, padding: 12, boxSizing: "content-box", marginTop: -12, marginRight: -12, marginBottom: -12, marginLeft: -12}} onClick={onClose} aria-label={tr("globalSearch.close", "Close search")}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClose(); } }} />
      </div>

      {/* ADDED 26 Dec 2026 (owner feedback) — kink-first filter chips.
          Built from kinks actually present in Contacts/Encounters, so picking
          one immediately shows who stated it, which encounters involved it,
          and when. Works with or without a typed query. */}
      {/* Anonymise mode hides the passive kink vocabulary too: typing a kink
          still searches as before, but the chip row does not advertise the
          user's kinks on a screen handed to someone else. */}
      {/* 28 Dec 2026 — shopping-style Filter & Sort bar replaces the old
          permanently visible kink chip row. Search bar above stays clean. */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", background: T.surface, borderBottom: `1px solid ${T.border}` }}>
        <button onClick={() => setShowFilterMenu((v) => !v)} aria-expanded={showFilterMenu} aria-label="Filter and sort"
          style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 32, padding: "6px 12px", borderRadius: radius.full, border: `1px solid ${filterCount ? activeFill : T.border}`, background: filterCount ? `${activeFill}15` : "transparent", color: filterCount ? (darkMode ? DARK_TEXT_SAFE.home : activeFill) : T.textPrimary, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: FONT_FAMILY }}>
          Filter &amp; Sort{filterCount > 0 ? ` (${filterCount})` : ""}
        </button>
        <span style={{ fontSize: 12, color: T.textSecondary }}>
          {sortMode === "chronological" ? "Most recent" : sortMode === "alphabetical" ? "A–Z" : "Oldest first"}
        </span>
        {filterCount > 0 && (
          <button onClick={clearFilters} style={{ marginLeft: "auto", minHeight: 32, padding: "6px 8px", border: "none", background: "transparent", color: T.textSecondary, fontSize: 12, fontWeight: 600, textDecoration: "underline", cursor: "pointer", fontFamily: FONT_FAMILY }}>
            Clear filters
          </button>
        )}
      </div>

      {showFilterMenu && (
        <div role="region" aria-label="Filter and sort options" style={{ maxHeight: "55vh", overflowY: "auto", padding: "12px 16px 16px", background: T.bg, borderBottom: `1px solid ${T.border}` }}>
          <FilterSection title="Sort by">
            {SEARCH_SORT_OPTIONS.map((s) => (
              <ChoiceChip key={s.key} label={s.label} active={sortMode === s.key}
                onClick={() => patchFilters({ sortMode: s.key })} />
            ))}
          </FilterSection>

          <FilterSection title="Record types">
            {options.types.map((x) => (
              <ChoiceChip key={x.id} label={x.name} active={filters.types.includes(x.id)}
                onClick={() => toggleIn("types", x.id)} />
            ))}
          </FilterSection>

          <FilterSection title="Date">
            {SEARCH_DATE_PRESETS.map((p) => (
              <ChoiceChip key={p.key} label={p.label} active={filters.datePreset === p.key && !filters.dateFrom && !filters.dateTo}
                onClick={() => patchFilters({ datePreset: p.key, dateFrom: "", dateTo: "" })} />
            ))}
          </FilterSection>
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <label style={{ flex: 1, fontSize: 12, color: T.textSecondary }}>From
              <input type="date" value={filters.dateFrom} onChange={(e) => patchFilters({ dateFrom: e.target.value })}
                aria-label="Date from" style={{ display: "block", width: "100%", marginTop: 4, padding: "8px 6px", minHeight: 36, borderRadius: radius.sm, border: `1px solid ${T.border}`, background: T.surfaceVariant, color: T.textPrimary, fontFamily: FONT_FAMILY, fontSize: 12, boxSizing: "border-box" }} />
            </label>
            <label style={{ flex: 1, fontSize: 12, color: T.textSecondary }}>To
              <input type="date" value={filters.dateTo} onChange={(e) => patchFilters({ dateTo: e.target.value })}
                aria-label="Date to" style={{ display: "block", width: "100%", marginTop: 4, padding: "8px 6px", minHeight: 36, borderRadius: radius.sm, border: `1px solid ${T.border}`, background: T.surfaceVariant, color: T.textPrimary, fontFamily: FONT_FAMILY, fontSize: 12, boxSizing: "border-box" }} />
            </label>
          </div>

          {!anonymise && (
            <>
              <FilterSection title="Kinks">
                {options.kinks.map((k) => (
                  <ChoiceChip key={k.id} label={k.name} active={filters.kinkIds.includes(k.id)}
                    onClick={() => toggleIn("kinkIds", k.id)} />
                ))}
              </FilterSection>
              <FilterSection title="People">
                {options.persons.map((p) => (
                  <ChoiceChip key={p.id} label={p.name} active={filters.personIds.includes(p.id)}
                    onClick={() => toggleIn("personIds", p.id)} />
                ))}
              </FilterSection>
              <FilterSection title="Age">
                {SEARCH_AGE_BANDS.map((b) => (
                  <ChoiceChip key={b.key} label={b.label} active={filters.ageBand === b.key}
                    onClick={() => patchFilters({ ageBand: b.key })} />
                ))}
              </FilterSection>
            </>
          )}

          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
            <button onClick={clearFilters} style={{ flex: 1, minHeight: 40, borderRadius: radius.full, border: `1px solid ${T.border}`, background: "transparent", color: T.textSecondary, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: FONT_FAMILY }}>
              Clear all
            </button>
            <button onClick={() => setShowFilterMenu(false)} style={{ flex: 2, minHeight: 40, borderRadius: radius.full, border: "none", background: activeFill, color: DARK.text, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: FONT_FAMILY }}>
              Show {results.length} result{results.length === 1 ? "" : "s"}
            </button>
          </div>
        </div>
      )}

      {/* Sort now lives inside the Filter & Sort menu above. */}
      <div aria-live="polite" aria-atomic="true" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap" }}>
        {hasCriteria && !indexReady
          ? "Searching"
          : hasCriteria && results.length > 0
            ? `${results.length} results found, sorted by ${SEARCH_SORT_OPTIONS.find((s) => s.key === sortMode)?.label || "most recent"}`
            : hasCriteria
              ? "No matches found"
              : ""}
      </div>

      <div tabIndex={0} style={{ flex: 1, overflowY: "auto" }}>
        {!hasCriteria && (
          <div style={{ padding: "40px 24px", textAlign: "center", color: T.textDisabled, fontSize: TYPE.control.fontSize }}>
            {tr("globalSearch.startTyping", "Start typing to search across every record in SHOS \u2014 Contacts, Encounters, Medications, Testing, Clinic Visits, Symptom Log, Vaccinations, Measurements, and Menstrual Health.")}
          </div>
        )}
        {hasCriteria && !indexReady && (
          // See the indexReady comment above. Deliberately says nothing about
          // whether there are matches, because at this point we genuinely do
          // not know.
          <div role="status" style={{ padding: "40px 24px", textAlign: "center", color: T.textDisabled, fontSize: TYPE.control.fontSize }}>
            {tr("globalSearch.searching", "Searching…")}
          </div>
        )}
        {hasCriteria && indexReady && results.length === 0 && (
          <div style={{ padding: "40px 24px", textAlign: "center", color: T.textDisabled, fontSize: TYPE.control.fontSize }}>
            {query.trim().length > 0
              ? tr("globalSearch.noMatches", "No matches for \"{query}\".", { query })
              : "No records match these filters."}
          </div>
        )}
        {groupedResults.map(([label, items]) => (
          <div key={label}>
            <div style={{ ...TYPE.sectionLabel, padding: "10px 16px 4px", color: T.textSecondary, background: T.bg }}>{label}</div>
            {items.map((r) => <ResultRow key={`${r.type}-${r.id}`} result={r} onSelect={handleSelect} query={query} activeKinkName={activeKinkName} />)}
          </div>
        ))}
      </div>
      </div>
    </div>
  );
}
