// TimezoneOverrideField — global device clock by default, per-record override
// only when the owner turns that off in Settings → Preferences.
import React, { useEffect, useState } from "react";
import { useTranslation } from "../i18n/index.js";
import { useLoadedState } from "../calculations/loadedRepositoryState";
import { AppPreferencesRepository, DEFAULT_APP_PREFERENCES } from "../repositories/appPreferencesRepository";
import { currentTimezoneOffsetMinutes } from "../calculations/dateInputHelpers";
import { formatOffsetInput, parseOffsetInput } from "../calculations/timezoneOverride";

export default function TimezoneOverrideField({ value, onChange, T, label = "Time zone at this time", autoSelected }) {
  const { t } = useTranslation();
  const [prefs] = useLoadedState(() => AppPreferencesRepository.getPreferences(), [], DEFAULT_APP_PREFERENCES);
  const [text, setText] = useState(formatOffsetInput(value));
  useEffect(() => { setText(formatOffsetInput(value)); }, [value]);
  const auto = autoSelected ?? (value == null);
  if (prefs.autoDeviceTimezone !== false) {
    return (
      <div style={{ padding: "8px 0", fontSize: 12, color: T.textSecondary }}>
        {t("preferences.timezoneAutoLine", "Using this device's clock automatically. Change in Settings → Preferences.")}
      </div>
    );
  }

  return (
    <div style={{ padding: "8px 0" }}>
      <div style={{ fontSize: 12, color: T.textSecondary, marginBottom: 4 }}>{label}</div>
      <div role="button" tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onChange(auto ? currentTimezoneOffsetMinutes() : null); } }}
        onClick={() => onChange(auto ? currentTimezoneOffsetMinutes() : null)}
        style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", minHeight: 44 }}>
        <div style={{ width: 20, height: 20, borderRadius: 4, border: `2px solid ${auto ? (T.medsBlue || T.textPrimary || "#1B1B1F") : T.border}`, background: auto ? (T.medsBlue || T.textPrimary || "#1B1B1F") : "transparent" }} />
        <span style={{ fontSize: 14, color: T.textPrimary }}>Use this device&apos;s clock (automatic)</span>
      </div>
      {!auto && (
        <div style={{ paddingTop: 6 }}>
          <input value={text} aria-label="Time zone offset, for example +01:00"
            onChange={(e) => {
              const next = e.target.value;
              setText(next);
              const parsed = parseOffsetInput(next);
              if (parsed !== null) onChange(parsed);
            }}
            placeholder="+00:00"
            style={{ width: "100%", padding: "10px 12px", borderRadius: 4, border: `1px solid ${T.border}`, background: T.surfaceVariant, color: T.textPrimary, fontFamily: "inherit", fontSize: 14, boxSizing: "border-box" }} />
          <div style={{ fontSize: 11, color: T.textSecondary, paddingTop: 3 }}>
            Like +01:00 or −05:00. Only changes interval maths — the time you see stays as typed.
          </div>
        </div>
      )}
    </div>
  );
}
