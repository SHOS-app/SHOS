// useRegistryPicker.js — 14 Dec 2026.
// The four registry pickers (Contacts, Encounters, MyProfile, Testing) had the
// same bug-prone LOGIC copied four times: loading, fuzzy suggestions, comma
// splitting, synonym resolution, "did you mean", role cycling and set-all.
// This hook owns that logic once. Each module keeps its own JSX because its
// accent, copy and displayed affordances are deliberately different.
//
// Flags preserve the existing per-module behaviour exactly:
//   extractRole    Contacts reads role words out of typed text
//   analyzeEntry   Kink-backed pickers offer umbrella/fuzzy alternatives
//   suggestClosest Testing offers a closest-name prompt
//   sortByUsage    Encounters orders suggestions by real use
//   normalizeInput Testing passes raw text through (others normalise tags)
//   onEmptyCommit  Contacts advances focus on an empty Enter
import { useState } from "react";
import { useLoadedMemo } from "../calculations/loadedRepositoryState";
import { fuzzyIncludes, findClosestMatch } from "../calculations/fuzzyMatch";
import { normalizeTag, extractKinkRoleFromText } from "../calculations/contactCalculations";
import { useRegistryUsage, sortByUsage } from "../calculations/registryUsage";

export const ROLE_POLES = [
  { label: "Top / Dom", anatomical: "Top", dynamic: "Dom" },
  { label: "Vers / Switch", anatomical: "Vers", dynamic: "Switch" },
  { label: "sub / bottom", anatomical: "bottom", dynamic: "sub" },
];

export function useRegistryPicker({
  registry, value, onChange,
  excludeIds = [], trackRole = false, roleOptions = [],
  resolveSynonym = (x) => x, analyzeEntry = null, getRoleOptionsForKink = null,
  extractRole = false, suggestClosest = false, sortByUsageFlag = false,
  normalizeInput = true, onEmptyCommit = null,
}) {
  const [draft, setDraft] = useState("");
  const [pendingSuggestion, setPendingSuggestion] = useState(null);
  const allEntries = useLoadedMemo(() => registry.getAll().then((all) => all.filter((e) => !e.isArchived)), [], []);
  const usage = useRegistryUsage(registry.storageKey);

  const missingNames = useLoadedMemo(async () => {
    const selectedIdsForLookup = trackRole ? value.map((v) => v.kinkId) : value;
    const missingIds = selectedIdsForLookup.filter((id) => !allEntries.some((e) => e.id === id));
    const map = new Map();
    await Promise.all(missingIds.map(async (id) => { const e = await registry.getById(id); if (e) map.set(id, e.name); }));
    return map;
  }, [value, allEntries], new Map());

  const nameFor = (id) => allEntries.find((e) => e.id === id)?.name || missingNames.get(id) || "?";
  const selectedIds = trackRole ? value.map((v) => v.kinkId) : value;
  const hasSelection = (id) => selectedIds.includes(id);
  const draftTrimmedForFilter = draft.trim();
  const baseSuggestions = (draftTrimmedForFilter
    ? allEntries.filter((e) => fuzzyIncludes(e.name, draftTrimmedForFilter))
    : allEntries
  ).filter((e) => !hasSelection(e.id) && !excludeIds.includes(e.id));
  const visibleSuggestions = (sortByUsageFlag ? sortByUsage(baseSuggestions, usage) : baseSuggestions).slice(0, 10);

  const addEntries = (ids) => {
    if (ids.length === 0) return;
    if (trackRole) onChange([...value, ...ids.map((id) => ({ kinkId: id, role: null }))]);
    else onChange([...value, ...ids]);
  };
  const removeEntry = (id) => {
    if (trackRole) onChange(value.filter((v) => v.kinkId !== id));
    else onChange(value.filter((v) => v !== id));
  };
  const resolveRoleOptions = (id) => (getRoleOptionsForKink ? getRoleOptionsForKink(nameFor(id)) : roleOptions);
  const cycleRole = (id) => {
    if (!trackRole) return;
    onChange(value.map((v) => {
      if (v.kinkId !== id) return v;
      const options = resolveRoleOptions(id);
      if (!options) return v;
      const nextIdx = options.indexOf(v.role) + 1;
      return { ...v, role: nextIdx >= options.length ? null : options[nextIdx] };
    }));
  };
  const setAllRoles = (pole) => {
    onChange(value.map((v) => {
      const optionsForThisKink = resolveRoleOptions(v.kinkId);
      if (!optionsForThisKink) return v;
      const role = optionsForThisKink.includes("Dom") ? pole.dynamic : pole.anatomical;
      return { ...v, role };
    }));
  };
  const finalizeEntry = async (resolvedName, role = null) => {
    const entry = await registry.findOrCreate(resolvedName);
    if (entry && !hasSelection(entry.id)) {
      if (trackRole) onChange([...value, { kinkId: entry.id, role }]);
      else onChange([...value, entry.id]);
    }
  };

  const extractionRoleOptions = getRoleOptionsForKink ? ["Top", "bottom", "Vers", "Dom", "sub", "Switch"] : roleOptions;
  const parsePart = (raw) => (extractRole
    ? extractKinkRoleFromText(raw, extractionRoleOptions)
    : { text: raw, role: null });

  const commitDraft = async (el) => {
    const raw = draft.trim();
    if (!raw) { if (el && onEmptyCommit) onEmptyCommit(el); setDraft(""); return; }
    const parts = raw.split(",").map((t) => t.trim()).filter(Boolean);

    if (analyzeEntry && parts.length === 1) {
      const parsed = parsePart(parts[0]);
      const analysis = await analyzeEntry(normalizeInput ? normalizeTag(parsed.text) : parsed.text);
      if (analysis.type === "umbrella" || analysis.type === "fuzzy-suggestion") {
        setPendingSuggestion({ ...analysis, role: parsed.role });
        setDraft("");
        return;
      }
    }
    if (suggestClosest && parts.length === 1 && !value.some((id) => nameFor(id).toLowerCase() === parts[0].toLowerCase())) {
      const closest = findClosestMatch(allEntries.filter((e) => !hasSelection(e.id)).map((e) => e.name), parts[0]);
      if (closest) { setPendingSuggestion({ typedAs: parts[0], suggestion: closest }); setDraft(""); return; }
    }

    const newSelections = [];
    for (const rawPart of parts) {
      const parsed = parsePart(rawPart);
      const text = normalizeInput ? normalizeTag(parsed.text) : parsed.text;
      const resolved = resolveSynonym(text);
      if (!resolved) continue;
      const entry = await registry.findOrCreate(resolved);
      if (entry && !hasSelection(entry.id) && !newSelections.some((s) => s.id === entry.id)) {
        newSelections.push({ id: entry.id, role: parsed.role });
      }
    }
    if (newSelections.length > 0) {
      if (trackRole) onChange([...value, ...newSelections.map((s) => ({ kinkId: s.id, role: s.role }))]);
      else onChange([...value, ...newSelections.map((s) => s.id)]);
    }
    setDraft("");
  };

  const tapSuggestion = (entry) => {
    if (!hasSelection(entry.id)) addEntries([entry.id]);
    setDraft("");
  };

  return {
    draft, setDraft, pendingSuggestion, setPendingSuggestion,
    allEntries, usage, nameFor, selectedIds, hasSelection, visibleSuggestions,
    addEntries, removeEntry, resolveRoleOptions, cycleRole, setAllRoles,
    finalizeEntry, commitDraft, tapSuggestion,
  };
}
