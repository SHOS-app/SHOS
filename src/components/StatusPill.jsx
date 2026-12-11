// StatusPill.jsx — 11 Dec 2026 (owner-approved standardisation).
// One at-a-glance state marker: an uppercase WORD plus an optional Phosphor
// icon, with tone carried by colour as well as text. Never emoji: the
// design manual forbids emoji as icons, and screen readers would say the
// emoji name instead of the state. Static pills are not role="status" —
// that is reserved for values that change without the user acting.
import { ACTION, ACTION_TEXT_SAFE, NEUTRAL } from "../calculations/designTokens";

export default function StatusPill({ label, tone = "neutral", icon: Icon, T, live = false, title }) {
  // A shared component may be handed a bare NEUTRAL/NEUTRAL_DARK theme that
  // lacks module/action keys. Read through a fallback (themeKeyCoverage guard).
  const pick = (key, fallback) => T?.[key] || fallback;
  const good = pick("actionGreen", ACTION.green);
  const goodText = pick("actionGreenText", ACTION_TEXT_SAFE.green);
  const warn = pick("goldText", ACTION.gold);
  const bad = pick("actionRed", ACTION.red);
  // A11y 11 Dec: raw actionRed on its own 1A tint is only ~3.97:1 at
  // 10px bold. Use the darker text-safe stand-in designed for exactly
  // this text-on-own-tint pattern (same fix the badges already use).
  const badText = pick("actionRedText", ACTION_TEXT_SAFE.red);
  const tones = {
    good: { fg: goodText, bg: `${good}1A`, border: good },
    warn: { fg: warn, bg: `${warn}1A`, border: warn },
    bad: { fg: badText, bg: `${bad}1A`, border: bad },
    neutral: { fg: pick("textSecondary", NEUTRAL.textSecondary), bg: pick("surface", NEUTRAL.surface), border: pick("border", NEUTRAL.border) },
  };
  const p = tones[tone] || tones.neutral;
  return (
    <span {...(live ? { role: "status" } : {})} title={title}
      style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px", borderRadius: 999, fontSize: 10, fontWeight: 800, letterSpacing: 0.4, textTransform: "uppercase", whiteSpace: "nowrap", color: p.fg, background: p.bg, border: `1px solid ${p.border}` }}>
      {Icon && <Icon size={11} weight="bold" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}
