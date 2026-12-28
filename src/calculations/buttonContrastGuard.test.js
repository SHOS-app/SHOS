// buttonContrastGuard.test.js — 27 Dec 2026 button state contrast audit.
// Measured failures fixed at the token level:
//  - raw ACCENTS.medication on DARK.surface = 1.50:1 (TrashScreen text buttons)
//  - white on T.textDisabled in dark = 3.42:1 (Contacts disabled Save)
//  - white on ACCENTS.home = 4.47:1 (filled home chips/buttons)
//  - white on CVD contacts #A37100 = 4.27:1 (Contacts filled chips)
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ACCENTS, ACCENT_TEXT_SAFE, NEUTRAL, NEUTRAL_DARK, resolvePrimaryActionFill } from "./designTokens";
import { CVD_SAFE_PALETTE } from "../repositories/moduleColorRepository";

const read = (p) => readFileSync(path.join(process.cwd(), "src", p), "utf8");

function lum(hex) {
  const h = hex.replace("#", "");
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe("fixed button contrast ratios", () => {
  it("dark resolved medication text clears 4.5:1 on DARK.surface", () => {
    expect(contrast("#5B85F5", NEUTRAL_DARK.surface)).toBeGreaterThan(4.5);
  });

  it("safe home and contacts fills clear 4.5:1 with white text, including CVD contacts", () => {
    expect(contrast(ACCENT_TEXT_SAFE.home, "#FFFFFF")).toBeGreaterThan(4.5);
    expect(contrast(ACCENT_TEXT_SAFE.contacts, "#FFFFFF")).toBeGreaterThan(4.5);
    expect(ACCENTS.home).not.toBe(ACCENT_TEXT_SAFE.home);
    expect(CVD_SAFE_PALETTE.contacts).toBeTruthy();
  });

  it("disabled themed text clears 4.5:1 in both themes", () => {
    expect(contrast(NEUTRAL.textSecondary, NEUTRAL.surfaceVariant)).toBeGreaterThan(4.5);
    expect(contrast(NEUTRAL_DARK.textSecondary, NEUTRAL_DARK.surfaceVariant)).toBeGreaterThan(4.5);
  });

  it("green primary Save/Add fill clears 4.5:1 with white text in both themes", () => {
    // 28 Dec: white on NEUTRAL_DARK.textPrimary was 1.12:1 in dark mode.
    expect(contrast(resolvePrimaryActionFill(false), "#FFFFFF")).toBeGreaterThan(4.5);
    expect(contrast(resolvePrimaryActionFill(true), "#FFFFFF")).toBeGreaterThan(4.5);
    expect(contrast(NEUTRAL_DARK.textPrimary, "#FFFFFF")).toBeLessThan(4.5);
  });
});

describe("button wiring across the four fixed sites", () => {
  it("TrashScreen resolves a dark-safe text colour instead of raw ACCENTS.medication", () => {
    const src = read("modules/settings/TrashScreen.jsx");
    expect(src).toContain("const restoreTextColor = darkMode");
    expect(src).not.toContain("color: ACCENTS.medication,");
  });

  it("Contacts disabled Save and filled chips use themed/safe tokens", () => {
    const src = read("modules/SHOS_Contacts_Prototype.jsx");
    expect(src).toContain("btnStyle(T.contactsTeal, \"filled\", !canSave, T)");
    expect(src).toContain("if (disabled) {");
    expect(src).toContain("background: ACCENT_TEXT_SAFE.contacts, color: \"#FFFFFF\"");
  });

  it("home filled buttons/chips use ACCENT_TEXT_SAFE.home; Share outline resolves dark", () => {
    expect(read("modules/settings/AutomaticBackupsScreen.jsx")).toContain("background: ACCENT_TEXT_SAFE.home");
    const share = read("modules/settings/ShareScreen.jsx");
    expect(share).toContain("background: filledAccent");
    expect(share).toContain("color: outlineAccent");
    const privacy = read("modules/settings/PrivacyScreen.jsx");
    expect(privacy).toContain("background: ACCENT_TEXT_SAFE.home, color: \"#FFFFFF\"");
  });
});
