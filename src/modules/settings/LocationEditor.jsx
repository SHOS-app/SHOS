// LocationEditor — explicit Save/Cancel editor for a single location.
// Settled 26 Dec design: LocationsScreen is the one home for viewing,
// filtering and editing locations. No on-blur writes — every field is local
// state until Save is tapped, so a mistyped address cannot silently persist.
import React, { useState } from "react";
import { BANNER_TEXT, FONT_FAMILY, RADIUS, TYPE, ACCENTS, resolvePrimaryActionFill } from "../../calculations/designTokens";
import { useDarkModePreference } from "../../calculations/darkModePreference";
import { useTranslation } from "../../i18n/index.js";
import { useAnonymiseMode, ANONYMISED } from "../../calculations/anonymiseDisplay";
import { useLoadedMemo, useLoadedState } from "../../calculations/loadedRepositoryState";
import { LocationsRepository, DEFAULT_LOCATION } from "../../repositories/locationsRepository";
import { canonicalLocationType } from "../../calculations/locationDirectory";
import { CustomOptionListsRepository } from "../../repositories/customOptionListsRepository";
import { ContactRepository } from "../../repositories/contactRepository";

export default function LocationEditor({ location = null, onSave, onCancel, T }) {
  const { t } = useTranslation();
  const [darkMode] = useDarkModePreference();
  const saveFill = resolvePrimaryActionFill(darkMode, ACCENTS.healthcare);
  const anonymise = useAnonymiseMode();
  const [form, setForm] = useState(() => ({ ...DEFAULT_LOCATION, ...(location || {}) }));
  const [typeOptions, setTypeOptions] = useLoadedState(
    () => CustomOptionListsRepository.getRanked("locationType"), [], []
  );
  const contacts = useLoadedMemo(
    () => ContactRepository.getAll().then((all) => all.filter((c) => !c.isArchived)), [], []
  );
  const [newType, setNewType] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const inputStyle = {
    width: "100%", padding: "10px 12px", borderRadius: RADIUS.sm,
    border: `1px solid ${T.border}`, background: T.surfaceVariant, color: T.textPrimary,
    fontFamily: FONT_FAMILY, fontSize: TYPE.control.fontSize, boxSizing: "border-box", marginBottom: 10,
  };
  // 28 Dec 2026 — one canonical list (the editable locationType option list).
  // LOCATION_TYPE_OPTIONS still held emoji-tagged legacy labels ("🚗 His Car")
  // alongside their plain equivalents ("His Car"), producing duplicate picker
  // entries. Legacy saved values are canonicalised so they stay selectable.
  const currentType = canonicalLocationType(form.type);
  const types = [...new Set([...typeOptions.map(canonicalLocationType), ...(currentType ? [currentType] : [])])];

  const addType = async () => {
    const value = newType.trim();
    if (!value) return;
    await CustomOptionListsRepository.add("locationType", value);
    setTypeOptions(await CustomOptionListsRepository.getRanked("locationType"));
    set("type", value);
    setNewType("");
  };

  const save = async () => {
    const name = form.name.trim();
    if (!name) { setStatus(t("locations.nameRequired", "Enter a location name.")); return; }
    setSaving(true);
    setStatus("");
    try {
      const payload = {
        name,
        type: currentType,
        address: (form.address || "").trim(),
        postcode: (form.postcode || "").trim(),
        notes: (form.notes || "").trim(),
        relatedContactId: form.relatedContactId || "",
      };
      if (location?.id) await LocationsRepository.update(location.id, payload);
      else await LocationsRepository.create(payload);
      await onSave();
    } catch {
      setStatus(t("locations.saveFailed", "Couldn't save — try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ padding: "14px", border: `1px solid ${T.border}`, borderRadius: RADIUS.md, background: T.surface, marginBottom: 12 }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: T.textPrimary, marginBottom: 10 }}>
        {location?.id ? t("locations.editOne", "Edit location") : t("locations.addOne", "Add location")}
      </div>
      <div aria-live="polite" role="status" style={{ fontSize: 12, color: status ? T.actionRed : T.textDisabled, minHeight: 16 }}>
        {status}
      </div>
      <input value={form.name || ""} onChange={(e) => set("name", e.target.value)}
        placeholder={t("locations.namePlaceholder", "Name (required)")}
        aria-label={t("locations.namePlaceholder", "Name (required)")} style={inputStyle} />
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        <select value={form.type || ""} onChange={(e) => set("type", e.target.value)}
          aria-label={t("locations.type", "Type")} style={{ ...inputStyle, flex: 1, marginBottom: 0 }}>
          <option value="">{t("locations.noType", "No type")}</option>
          {types.map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <input value={newType} onChange={(e) => setNewType(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && newType.trim()) { e.preventDefault(); addType(); } }}
          placeholder={t("locations.newType", "New type")} aria-label={t("locations.newType", "New type")}
          style={{ ...inputStyle, flex: 1, marginBottom: 0 }} />
        <button onClick={addType} disabled={!newType.trim()} style={{ padding: "8px 12px", borderRadius: RADIUS.sm, border: `1px solid ${T.border}`, background: "transparent", color: newType.trim() ? T.textPrimary : T.textDisabled, cursor: newType.trim() ? "pointer" : "default", fontFamily: FONT_FAMILY, fontSize: 12 }}>
          {t("locations.addType", "Add")}
        </button>
      </div>
      <input value={form.address || ""} onChange={(e) => set("address", e.target.value)}
        placeholder={t("locations.addressPlaceholder", "Address")}
        aria-label={t("locations.addressPlaceholder", "Address")} style={inputStyle} />
      <input value={form.postcode || ""} onChange={(e) => set("postcode", e.target.value)}
        placeholder={t("locations.postcodePlaceholder", "Postcode")}
        aria-label={t("locations.postcodePlaceholder", "Postcode")} style={inputStyle} />
      <select value={form.relatedContactId || ""} onChange={(e) => set("relatedContactId", e.target.value)}
        aria-label={t("locations.linkedContact", "Linked to")} style={inputStyle}>
        <option value="">{t("locations.noContact", "None")}</option>
        {contacts.map((c) => <option key={c.id} value={c.id}>{anonymise ? ANONYMISED : (c.nickname || c.name)}</option>)}
      </select>
      <textarea value={form.notes || ""} onChange={(e) => set("notes", e.target.value)}
        placeholder={t("locations.notesPlaceholder", "Notes (optional)")}
        aria-label={t("locations.notesPlaceholder", "Notes (optional)")}
        rows={2} style={{ ...inputStyle, resize: "vertical", marginBottom: 12 }} />
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={save} disabled={saving} style={{ padding: "10px 18px", borderRadius: RADIUS.full, border: "none", background: saveFill, color: BANNER_TEXT, fontSize: TYPE.control.fontSize, fontWeight: 700, cursor: saving ? "default" : "pointer", fontFamily: FONT_FAMILY }}>
          {t("common.save", "Save")}
        </button>
        <button onClick={onCancel} style={{ padding: "10px 18px", borderRadius: RADIUS.full, border: `1px solid ${T.border}`, background: "transparent", color: T.textPrimary, fontSize: TYPE.control.fontSize, fontWeight: 600, cursor: "pointer", fontFamily: FONT_FAMILY }}>
          {t("common.cancel", "Cancel")}
        </button>
      </div>
    </div>
  );
}
