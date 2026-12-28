// LocationsScreen — the single home for saved places: browse, filter by type
// or query, add/edit/archive with explicit Save/Cancel, copy or open in Maps,
// and tap through to linked encounters and clinic visits. A Workspace over
// LocationsRepository — owns no data of its own.
import React, { useState, useRef, useEffect } from "react";
import { FONT_FAMILY, NEUTRAL_DARK as DARK } from "../../calculations/designTokens";
import { CaretLeftIcon as ChevronLeft, MapPinIcon as MapPin, CopyIcon as Copy, ArrowSquareOutIcon as OpenExternal, WarningIcon as AlertTriangle } from "@phosphor-icons/react";
import { ACCENTS, BANNER_TEXT, NEUTRAL, RADIUS, TYPE, resolvePrimaryActionFill } from "../../calculations/designTokens";
import { useDarkModePreference } from "../../calculations/darkModePreference";
import { useTranslation } from "../../i18n/index.js";
import { useEscapeToClose } from "../../components/useEscapeToClose";
import { useLoadedMemo } from "../../calculations/loadedRepositoryState";
import { LocationsRepository } from "../../repositories/locationsRepository";
import { ContactRepository } from "../../repositories/contactRepository";
import { EncounterRepository } from "../../repositories/encounterRepository";
import { ClinicVisitsRepository } from "../../repositories/clinicVisitsRepository";
import { formatAddress, hasAddress, buildMapsSearchUrl, groupLocationsByType, needsAddressNudge, filterLocationsForDirectory } from "../../calculations/locationDirectory";
import { formatRelativeDate } from "../../calculations/encounterCalculations";
import { useAnonymiseMode, ANONYMISED } from "../../calculations/anonymiseDisplay";
import LocationEditor from "./LocationEditor";

function LocationCard({ location, contactName, linked, anonymise, T, darkMode, onCopied, onError, onNavigateToRecord, onEdit, onRequestArchive, onConfirmArchive, onCancelArchive, confirmingArchive }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const usedByCount = linked.length;
  const nudge = needsAddressNudge(location, { usedByCount });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatAddress(location));
      setCopied(true);
      onCopied?.();
    } catch {
      onError?.(t("locations.copyFailed", "Couldn't copy — select the address manually."));
    }
  };
  const mapsUrl = hasAddress(location) && !anonymise ? buildMapsSearchUrl(location) : null;
  const chipBg = darkMode ? DARK.surfaceVariant : NEUTRAL.surfaceVariant;
  return (
    <div style={{ padding: "12px 14px", borderBottom: `1px solid ${T.border}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: T.textPrimary }}>{anonymise ? ANONYMISED : location.name}</span>
        {location.type && !anonymise && <span style={{ fontSize: 10, fontWeight: 700, color: T.textSecondary, background: chipBg, borderRadius: 999, padding: "2px 8px" }}>{location.type}</span>}
      </div>
      {anonymise ? (
        <div style={{ fontSize: 12, color: T.textDisabled, marginTop: 4 }}>{ANONYMISED}</div>
      ) : hasAddress(location) ? (
        <div style={{ fontSize: 12, color: T.textSecondary, marginTop: 4 }}>{formatAddress(location)}</div>
      ) : (
        <div style={{ fontSize: 12, color: nudge ? T.actionRed : T.textDisabled, marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
          {nudge && <AlertTriangle size={12} />}{t("locations.noAddress", "No address saved")}
        </div>
      )}
      {contactName && !anonymise && <div style={{ fontSize: 11, color: T.textDisabled, marginTop: 2 }}>{t("locations.linkedContact", "Linked to")}: {contactName}</div>}
      {linked.length > 0 && (
        <div style={{ marginTop: 6 }}>
          <div style={{ fontSize: 11, color: T.textSecondary }}>
            {t("locations.linkedRecords", "Used in {count} records", { count: linked.length })}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
            {linked.slice(0, 6).map((item) => (
              <button key={`${item.kind}:${item.id}`} onClick={() => onNavigateToRecord?.(item.tab, item.id, item.subTab)}
                aria-label={`${anonymise ? (item.kind === "encounter" ? "Encounter" : "Clinic visit") : item.title}${item.date ? ` · ${item.date}` : ""}`}
                style={{ padding: "4px 9px", borderRadius: 999, border: `1px solid ${T.border}`, background: chipBg, color: T.textPrimary, fontSize: 11, cursor: "pointer", fontFamily: FONT_FAMILY }}>
                {anonymise ? (item.kind === "encounter" ? "Encounter" : "Clinic visit") : item.title}{item.date ? ` · ${item.date}` : ""}
              </button>
            ))}
            {linked.length > 6 && <span style={{ fontSize: 11, color: T.textDisabled, alignSelf: "center" }}>+{linked.length - 6}</span>}
          </div>
        </div>
      )}
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <button onClick={copy} disabled={anonymise || !hasAddress(location)} aria-label={t("locations.copyAddress", "Copy address")}
          style={{ padding: "7px 12px", borderRadius: 999, border: `1px solid ${T.border}`, background: "transparent", color: !anonymise && hasAddress(location) ? T.textPrimary : T.textDisabled, fontSize: 12, fontWeight: 600, cursor: !anonymise && hasAddress(location) ? "pointer" : "default" }}>
          <Copy size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />{copied ? t("locations.copied", "Copied") : t("locations.copyAddress", "Copy address")}
        </button>
        {mapsUrl && (
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" aria-label={t("locations.openMaps", "Open in Maps")}
            style={{ padding: "7px 12px", borderRadius: 999, border: `1px solid ${ACCENTS.healthcare}`, color: T.textPrimary, background: "transparent", fontSize: 12, fontWeight: 700, cursor: "pointer", textDecoration: "none" }}>
            <OpenExternal size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />{t("locations.openMaps", "Open in Maps")}
          </a>
        )}
        {!anonymise && (
          <>
            <button onClick={onEdit} aria-label={t("locations.editOne", "Edit location")}
              style={{ padding: "7px 12px", borderRadius: 999, border: `1px solid ${T.border}`, background: "transparent", color: T.textPrimary, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: FONT_FAMILY }}>
              {t("locations.editButton", "Edit")}
            </button>
            {confirmingArchive ? (
              <>
                <button onClick={onConfirmArchive} style={{ padding: "7px 12px", borderRadius: 999, border: `1px solid ${T.actionRed}`, background: T.actionRed, color: BANNER_TEXT, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: FONT_FAMILY }}>
                  {t("locations.confirmArchive", "Confirm archive")}
                </button>
                <button onClick={onCancelArchive} style={{ padding: "7px 12px", borderRadius: 999, border: `1px solid ${T.border}`, background: "transparent", color: T.textSecondary, fontSize: 12, cursor: "pointer", fontFamily: FONT_FAMILY }}>
                  {t("common.cancel", "Cancel")}
                </button>
              </>
            ) : (
              <button onClick={onRequestArchive} aria-label={t("locations.archive", "Archive location")}
                style={{ padding: "7px 12px", borderRadius: 999, border: `1px solid ${T.border}`, background: "transparent", color: T.textSecondary, fontSize: 12, cursor: "pointer", fontFamily: FONT_FAMILY }}>
                {t("locations.archive", "Archive")}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function LocationsScreen({ onClose, onNavigateToRecord, onOpenManageLists }) {
  const { t } = useTranslation();
  const [darkMode] = useDarkModePreference();
  // FIXED 26 Dec (second pass): this directory shows real addresses, contact
  // names and linked encounter titles, so it must honour Anonymise mode like
  // the nine top-level modules in anonymiseCoverageGuard.
  const anonymise = useAnonymiseMode();
  const T = darkMode ? DARK : NEUTRAL;
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [status, setStatus] = useState("");
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null); // null | { location }
  const [confirmingArchiveId, setConfirmingArchiveId] = useState(null);
  const dialogRef = useRef(null);
  useEffect(() => { dialogRef.current?.focus(); }, []);
  // AX2 (25 Nov): Escape closes this settings dialog.
  useEscapeToClose(onClose);

  // Re-read through the real repository whenever an edit or archive lands.
  const locations = useLoadedMemo(
    () => LocationsRepository.getAll().then((all) => all.filter((l) => !l.isArchived)),
    [revision], []
  );
  const contacts = useLoadedMemo(() => ContactRepository.getAll(), [], []);
  const encounters = useLoadedMemo(() => EncounterRepository.getAll(), [], []);
  const visits = useLoadedMemo(() => ClinicVisitsRepository.getAll(), [], []);

  // FIXED 26 Dec 2026 (owner feedback): usedByCount was computed and thrown
  // away, so a location looked unconnected to the encounters and clinic visits
  // that actually reference it. Build the real links once and let each chip
  // deep-link straight to the record through App's navigateToRecord.
  const linkedByLocation = {};
  const addLink = (id, item) => {
    if (!id) return;
    (linkedByLocation[id] ||= []).push(item);
  };
  encounters.filter((e) => !e.isArchived).forEach((e) => addLink(e.locationId, {
    id: e.id, kind: "encounter", tab: "activity", subTab: undefined,
    title: e.title || e.encounterType || "Encounter",
    sortDate: e.date || null,
    date: e.date ? formatRelativeDate(e.date) : "",
  }));
  visits.filter((v) => !v.isArchived).forEach((v) => addLink(v.locationId, {
    id: v.id, kind: "clinicVisit", tab: "healthcare", subTab: "clinicVisits",
    title: v.title || "Clinic visit",
    sortDate: v.date || null,
    date: v.date ? formatRelativeDate(v.date) : "",
  }));
  Object.values(linkedByLocation).forEach((items) => items.sort((a, b) => {
    if (!a.sortDate && !b.sortDate) return 0;
    if (!a.sortDate) return 1;
    if (!b.sortDate) return -1;
    return new Date(b.sortDate) - new Date(a.sortDate);
  }));
  const contactName = (id) => (contacts.find((c) => c.id === id)?.nickname || contacts.find((c) => c.id === id)?.name || "");
  const allGroups = groupLocationsByType(locations);
  const typeChips = allGroups.filter((g) => g.type).map((g) => ({ type: g.type, label: g.label }));
  const hasUntyped = allGroups.some((g) => !g.type);
  const filtered = groupLocationsByType(
    filterLocationsForDirectory(locations, { type: typeFilter, query })
  );
  const showStatus = (msg) => { setStatus(msg); setTimeout(() => setStatus(""), 2500); };
  const archiveLocation = async (id) => {
    await LocationsRepository.archive(id);
    setConfirmingArchiveId(null);
    setRevision((r) => r + 1);
    showStatus(t("locations.archivedStatus", "Location archived."));
  };

  return (
    <div ref={dialogRef} role="dialog" aria-label={t("locations.title", "Locations")} tabIndex={0} style={{ position: "fixed", inset: 0, paddingTop: "env(safe-area-inset-top)", paddingBottom: "calc(80px + env(safe-area-inset-bottom))", background: T.bg, zIndex: 220, overflowY: "auto", fontFamily: FONT_FAMILY }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 16, position: "sticky", top: 0, background: T.bg, borderBottom: `1px solid ${T.border}` }}>
        <div aria-hidden="true" data-notch-band="1" style={{ position: "absolute", left: 0, right: 0, bottom: "100%", height: "env(safe-area-inset-top)", background: T.bg, pointerEvents: "none" }} />
        <ChevronLeft size={22} color={T.textPrimary} style={{ cursor: "pointer", padding: 11, boxSizing: "content-box", marginTop: -11, marginRight: -11, marginBottom: -11, marginLeft: -11 }} onClick={onClose} role="button" tabIndex={0} aria-label={t("common.back", "Back")} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClose(); } }} />
        <h1 style={{ ...TYPE.subScreenTitle, margin: 0, flex: 1, color: T.textPrimary }}>{t("locations.title", "Locations")}</h1>
        {!anonymise && (
          <>
            <button onClick={() => setEditing({ location: null })} aria-label={t("locations.addOne", "Add location")}
              style={{ padding: "7px 12px", borderRadius: 999, border: `1px solid ${ACCENTS.healthcare}`, background: resolvePrimaryActionFill(darkMode, ACCENTS.healthcare), color: BANNER_TEXT, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: FONT_FAMILY }}>
              {t("locations.addButton", "+ Add")}
            </button>
            {onOpenManageLists && (
              <button onClick={onOpenManageLists} aria-label={t("locations.manageLists", "Manage lists")}
                style={{ padding: "7px 12px", borderRadius: 999, border: `1px solid ${T.border}`, background: "transparent", color: T.textPrimary, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: FONT_FAMILY }}>
                {t("locations.manageLists", "Manage lists")}
              </button>
            )}
          </>
        )}
      </div>
      <div style={{ padding: 16 }}>
        <div style={{ fontSize: 12, color: T.textSecondary, marginBottom: 12, lineHeight: 1.45 }}>
          {t("locations.intro", "Saved places with their addresses, linked encounters and clinic visits. Copy an address, open it in Maps, or edit with Save.")}
        </div>
        {editing && (
          <LocationEditor location={editing.location} T={T}
            onSave={() => {
              setEditing(null);
              setRevision((r) => r + 1);
              showStatus(t("locations.savedStatus", "Location saved."));
            }}
            onCancel={() => setEditing(null)} />
        )}
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("locations.search", "Search locations")} aria-label={t("locations.search", "Search locations")}
          style={{ width: "100%", padding: "10px 12px", borderRadius: RADIUS.sm, border: `1px solid ${T.border}`, background: T.surfaceVariant, color: T.textPrimary, fontFamily: FONT_FAMILY, fontSize: TYPE.control.fontSize, boxSizing: "border-box", marginBottom: 10 }} />
        {typeChips.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
            <div onClick={() => setTypeFilter("")} role="button" tabIndex={0} aria-pressed={typeFilter === ""}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setTypeFilter(""); } }}
              style={{ padding: "5px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600, cursor: "pointer", border: `1px solid ${!typeFilter ? T.textPrimary : T.border}`, color: !typeFilter ? T.surface : T.textSecondary, background: !typeFilter ? T.textPrimary : "transparent" }}>
              {t("locations.allTypes", "All types")}
            </div>
            {hasUntyped && (() => {
              const active = typeFilter === "__untyped__";
              return (
                <div key="__untyped__" onClick={() => setTypeFilter(active ? "" : "__untyped__")} role="button" tabIndex={0} aria-pressed={active}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setTypeFilter(active ? "" : "__untyped__"); } }}
                  style={{ padding: "5px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600, cursor: "pointer", border: `1px solid ${active ? T.textPrimary : T.border}`, color: active ? T.surface : T.textSecondary, background: active ? T.textPrimary : "transparent" }}>
                  Untyped
                </div>
              );
            })()}
            {typeChips.map((c) => {
              const active = typeFilter === c.type;
              return (
                <div key={c.type} onClick={() => setTypeFilter(active ? "" : c.type)} role="button" tabIndex={0} aria-pressed={active}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setTypeFilter(active ? "" : c.type); } }}
                  style={{ padding: "5px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600, cursor: "pointer", border: `1px solid ${active ? T.textPrimary : T.border}`, color: active ? T.surface : T.textSecondary, background: active ? T.textPrimary : "transparent" }}>
                  {c.label}
                </div>
              );
            })}
          </div>
        )}
        <div aria-live="polite" role="status" style={{ fontSize: 12, color: T.textSecondary, minHeight: 18, marginBottom: 8 }}>{status}</div>
        {filtered.length === 0 && <div style={{ fontSize: 12, color: T.textDisabled }}>{t("locations.empty", "No locations saved yet.")}</div>}
        {filtered.map((g) => (
          <div key={g.type} style={{ marginBottom: 18 }}>
            <div style={{ ...TYPE.sectionLabel, color: T.textDisabled, padding: "0 0 6px" }}>{g.label}</div>
            <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: RADIUS.md, overflow: "hidden" }}>
              {g.locations.map((loc) => (
                <LocationCard key={loc.id} location={loc} contactName={contactName(loc.relatedContactId)} linked={linkedByLocation[loc.id] || []} anonymise={anonymise} T={T} darkMode={darkMode}
                  onNavigateToRecord={onNavigateToRecord}
                  onEdit={() => setEditing({ location: loc })}
                  onRequestArchive={() => setConfirmingArchiveId(loc.id)}
                  onConfirmArchive={() => archiveLocation(loc.id)}
                  onCancelArchive={() => setConfirmingArchiveId(null)}
                  confirmingArchive={confirmingArchiveId === loc.id}
                  onCopied={() => showStatus(t("locations.copiedStatus", "Address copied."))}
                  onError={showStatus} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default LocationsScreen;
