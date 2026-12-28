// ManageListsScreen — extracted verbatim from src/modules/SHOS_Settings_Prototype.jsx
// (24 Sep 2026 settings split). Behavior unchanged; only the file moved.
import React, { useState, useRef, useEffect } from "react";
import { FONT_FAMILY, NEUTRAL_DARK as DARK } from "../../calculations/designTokens";
import { CaretLeftIcon as ChevronLeft, CaretRightIcon as ChevronRight, ListChecksIcon as ClipboardCheck, FireIcon as Flame, MicroscopeIcon as Microscope, PillIcon as Pill, ShieldIcon as Shield, StethoscopeIcon as Stethoscope, MapPinIcon as MapPin } from "@phosphor-icons/react";
import { ACCENTS, NEUTRAL, RADIUS, TYPE } from "../../calculations/designTokens";
import { useDarkModePreference } from "../../calculations/darkModePreference";
import { useTranslation } from "../../i18n/index.js";
import { useEscapeToClose } from "../../components/useEscapeToClose";
import { useLoadedMemo, useLoadedState } from "../../calculations/loadedRepositoryState";
import { LocationsRepository } from "../../repositories/locationsRepository";
import { useAnonymiseMode, ANONYMISED } from "../../calculations/anonymiseDisplay";
import { KinkRegistry } from "../../registries/kinkRegistry";
import { ChemsRegistry } from "../../registries/chemsRegistry";
import { ProtectionRegistry } from "../../registries/protectionRegistry";
import { SymptomsRegistry } from "../../registries/symptomsRegistry";
import { OrganismRegistry } from "../../registries/organismRegistry";
import { ResultsRegistry } from "../../registries/resultsRegistry";
import RegistryManagementScreen from "../SHOS_RegistryManagement_Prototype";
import { OptionListDetail, ICON_COMPONENTS as OPTION_LIST_ICON_COMPONENTS } from "../SHOS_OptionListEditor_Prototype";
import { CustomOptionListsRepository, OPTION_LIST_LABELS, OPTION_LIST_ICONS } from "../../repositories/customOptionListsRepository";

// SETTLED 26 Dec: Locations is edited in exactly one place — LocationsScreen
// with LocationEditor (explicit Save/Cancel). The old on-blur LocationExtraFields
// editor was retired so a mistyped address can never silently persist and there
// is only one definition of the edit form. The row below delegates to it.

// Usage counts are resolved inside RegistryManagementScreen from each
// registry's own storageKey, so this list only has to name the registry.
const REGISTRIES = [
  { key: "kink", label: "Kink Registry", registry: KinkRegistry, color: "#E5484D", icon: Flame },
  { key: "protection", label: "Protection Registry", registry: ProtectionRegistry, color: "#E24E9C", icon: Shield },
  { key: "chems", label: "Chems Registry", registry: ChemsRegistry, color: "#5B5B62", icon: Pill },
  { key: "symptoms", label: "Symptoms Registry", registry: SymptomsRegistry, color: ACCENTS.healthcare, icon: Stethoscope },
  { key: "organism", label: "Organism Registry", registry: OrganismRegistry, color: ACCENTS.healthcare, icon: Microscope },
  { key: "results", label: "Results Registry", registry: ResultsRegistry, color: ACCENTS.healthcare, icon: ClipboardCheck },
  { key: "locations", label: "Locations", registry: LocationsRepository, color: "#E24E9C", icon: MapPin },
];

// CHANGED 1 Sep 2026 — real ask: "check settings not unnecessarily over
// engineered - combine into similar things if better." Registries and
// Option lists were two separate top-level Settings rows that do the
// exact same conceptual job to anyone using the app — "edit the picker
// choices used across the app" — differing only in an internal
// implementation detail (ID-based registry with a usage count vs a
// flat editable string list) nobody outside this codebase needs to
// see. Combined into one screen with a tab switcher; each tab's own
// row-list body is unchanged, RegistryManagementScreen/OptionListDetail
// still do all the real add/rename/archive work exactly as before —
// this only touches how the two lists are ENTERED, not how they work.
export function ManageListsScreen({ onClose, onOpenLocations }) {
  const { t } = useTranslation();
  const [darkMode] = useDarkModePreference();
  const anonymise = useAnonymiseMode();
  const [tab, setTab] = useState("registries");
  const [openRegistry, setOpenRegistry] = useState(null);
  const [openOptionList, setOpenOptionList] = useState(null);
  const optionListNames = CustomOptionListsRepository.getAllListNames();
  // CHANGED — Phase 2 encryption groundwork: CustomOptionListsRepository
  // went async — `.get(name).length` used to be a synchronous per-row
  // render call inside the JSX .map() below, which can't itself await;
  // resolved into a lookup object ahead of time instead.
  const listCounts = useLoadedMemo(async () => {
    const entries = await Promise.all(optionListNames.map(async (name) => [name, (await CustomOptionListsRepository.get(name)).length]));
    return Object.fromEntries(entries);
  }, [], {});
  const dialogRef = useRef(null);
  useEffect(() => { dialogRef.current?.focus(); }, []);
  // AX2 (25 Nov): Escape closes this settings dialog; any nested editor's
  // own key handling wins first through the shared hook's defaultPrevented check.
  useEscapeToClose(onClose);

  return (
    <div ref={dialogRef} role="dialog" aria-label={t("manageLists.title", "Manage lists")} tabIndex={0} style={{ position: "fixed", inset: 0, paddingTop: "env(safe-area-inset-top)", paddingBottom: "calc(80px + env(safe-area-inset-bottom))", background: darkMode ? DARK.bg : NEUTRAL.bg, zIndex: 220, overflowY: "auto", fontFamily: FONT_FAMILY }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 16, position: "sticky", top: 0, background: darkMode ? DARK.bg : NEUTRAL.bg, borderBottom: "1px solid " + (darkMode ? DARK.border : NEUTRAL.border) }}><div aria-hidden="true" data-notch-band="1" style={{ position: "absolute", left: 0, right: 0, bottom: "100%", height: "env(safe-area-inset-top)", background: darkMode ? DARK.bg : NEUTRAL.bg, pointerEvents: "none" }} />
        <ChevronLeft size={22} color={darkMode ? DARK.textPrimary : NEUTRAL.textPrimary} style={{ cursor: "pointer", padding: 11, boxSizing: "content-box", marginTop: -11, marginRight: -11, marginBottom: -11, marginLeft: -11 }} onClick={onClose} role="button" tabIndex={0} aria-label={t("common.back", "Back")} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); } }} />
        <h1 style={{ ...TYPE.subScreenTitle, margin: 0, color: darkMode ? DARK.textPrimary : NEUTRAL.textPrimary }}>{t("manageLists.title", "Manage lists")}</h1>
      </div>
      <div style={{ display: "flex", gap: 8, padding: "12px 16px 0" }}>
        {[["registries", t("manageLists.tabRegistries", "Registries")], ["options", t("manageLists.tabOptions", "Option lists")]].map(([key, label]) => (
          <div key={key} onClick={() => setTab(key)} role="button" tabIndex={0} aria-pressed={tab === key} aria-label={label} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setTab(key); } }}
            style={{ flex: 1, textAlign: "center", padding: "8px 0", borderRadius: 999, cursor: "pointer", fontSize: TYPE.control.fontSize, fontWeight: 700, background: tab === key ? ACCENTS.healthcare : (darkMode ? DARK.surfaceVariant : "#E8E8EC"), color: tab === key ? "#FFFFFF" : (darkMode ? DARK.textSecondary : NEUTRAL.textSecondary) }}>
            {label}
          </div>
        ))}
      </div>
      {tab === "registries" ? (
        <>
          <div style={{ fontSize: 12, color: darkMode ? DARK.textSecondary : NEUTRAL.textSecondary, padding: "10px 16px 0" }}>
            {t("manageLists.registriesIntro", "Shared vocabularies used across Contacts, Encounters, Testing, and Clinic Visits — rename or archive an entry directly, rather than only through whichever picker happens to reference it.")}
          </div>
          <div style={{ background: darkMode ? DARK.surface : NEUTRAL.surface, border: "1px solid " + (darkMode ? DARK.border : NEUTRAL.border), borderRadius: RADIUS.md, margin: "16px 16px 20px", overflow: "hidden" }}>
            {REGISTRIES.map((r) => (
              <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); } }} key={r.key}
                onClick={() => (r.key === "locations" && onOpenLocations ? onOpenLocations() : setOpenRegistry(r))}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", borderBottom: "1px solid " + (darkMode ? DARK.border : NEUTRAL.border), cursor: "pointer", minHeight: 44 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 999, background: `${r.color}1A`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <r.icon size={14} color={r.color} />
                  </div>
                  <span style={{ fontSize: 14, color: darkMode ? DARK.textPrimary : NEUTRAL.textPrimary, fontWeight: 500 }}>
                    {r.key === "locations" && anonymise ? ANONYMISED : r.label}
                  </span>
                </div>
                <ChevronRight size={16} color={darkMode ? DARK.textDisabled : NEUTRAL.textDisabled} />
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div style={{ fontSize: 12, color: darkMode ? DARK.textSecondary : NEUTRAL.textSecondary, padding: "10px 16px 0" }}>
            {t("manageLists.optionsIntro", "Add, rename, or reorder the simple option lists used across the app — no code, no waiting on a rebuild. Changes here are permanent on this device and survive future app updates.")}
          </div>
          <div style={{ background: darkMode ? DARK.surface : NEUTRAL.surface, border: "1px solid " + (darkMode ? DARK.border : NEUTRAL.border), borderRadius: RADIUS.md, margin: "16px 16px 20px", overflow: "hidden" }}>
            {optionListNames.map((name) => {
              const iconConfig = OPTION_LIST_ICONS[name];
              const IconComponent = iconConfig ? OPTION_LIST_ICON_COMPONENTS[iconConfig.icon] : null;
              return (
                <div role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); } }} key={name} onClick={() => setOpenOptionList(name)}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px", borderBottom: "1px solid " + (darkMode ? DARK.border : NEUTRAL.border), cursor: "pointer" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {IconComponent && (
                      <div style={{ width: 28, height: 28, borderRadius: 999, background: `${iconConfig.color}1A`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <IconComponent size={14} color={iconConfig.color} />
                      </div>
                    )}
                    <span style={{ fontSize: 14, color: darkMode ? DARK.textPrimary : NEUTRAL.textPrimary, fontWeight: 500 }}>{OPTION_LIST_LABELS[name] || name}</span>
                  </div>
                  <span style={{ fontSize: 12, color: darkMode ? DARK.textDisabled : NEUTRAL.textDisabled }}>{listCounts[name] ?? 0} options ›</span>
                </div>
              );
            })}
          </div>
        </>
      )}
      {openRegistry && (
        <RegistryManagementScreen registry={openRegistry.registry} label={openRegistry.label} color={openRegistry.color} renderExtra={openRegistry.renderExtra} onClose={() => setOpenRegistry(null)} />
      )}
      {openOptionList && <OptionListDetail listName={openOptionList} onClose={() => setOpenOptionList(null)} />}
    </div>
  );
}
// ADDED 1 Sep 2026 — real ask: "want resources section in settings
// maybe - domestic violence, contraceptive advice, hrt and trans
// support, charities, clinical justifications used, finding a local
// clinic or ordering... sexual health test postal." See
// resourcesRepository.js's own header for why every entry seeds with a
// real org name but a deliberately blank link/notes field — this
// screen is where the user fills those in themselves.
// ADDED — real ask: resource links (and phone numbers, same field —
// see the input's own "Link or phone number" placeholder below) used
// to render as plain text, not clickable. Builds a real tappable href
// for whichever shape the saved value actually is, rather than
// assuming it's always a URL.

export default ManageListsScreen;
