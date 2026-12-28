// colourRoleGuard.test.js — 28 Dec 2026
// Maintains the two-role rule across light, dark and colour-blind palettes:
//   DARK_TEXT_SAFE      = text/icons ON a dark surface (must clear 4.5:1)
//   WHITE_TEXT_FILL_SAFE = filled control WITH white text (must clear 4.5:1)
// Brightened dark-stroke companions must never be reused as white-text fills
// or small text, which caused five measured dark+CVD axe failures.
import fs from "fs";
import path from "path";
import { describe, it, expect } from "vitest";
import { NEUTRAL_DARK, DARK_TEXT_SAFE, WHITE_TEXT_FILL_SAFE, resolvePrimaryActionFill } from "./designTokens";

const read = (p) => fs.readFileSync(path.resolve(process.cwd(), "src", p), "utf8");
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

describe("two-role colour safety across themes", () => {
  it("every dark text-safe token clears 4.5:1 on dark surface and bg", () => {
    for (const [name, hex] of Object.entries(DARK_TEXT_SAFE)) {
      expect(contrast(hex, NEUTRAL_DARK.surface), `${name} on dark surface`).toBeGreaterThan(4.5);
      expect(contrast(hex, NEUTRAL_DARK.bg), `${name} on dark bg`).toBeGreaterThan(4.5);
    }
  });

  it("every white-text fill token clears 4.5:1 with white text", () => {
    for (const [name, hex] of Object.entries(WHITE_TEXT_FILL_SAFE)) {
      expect(contrast(hex, "#FFFFFF"), `${name} with white text`).toBeGreaterThan(4.5);
    }
    expect(contrast(resolvePrimaryActionFill(false), "#FFFFFF")).toBeGreaterThan(4.5);
    expect(contrast(resolvePrimaryActionFill(true), "#FFFFFF")).toBeGreaterThan(4.5);
  });

  it("DEMO badges never use textDisabled as a white-text background", () => {
    const modulesDir = path.resolve(process.cwd(), "src/modules");
    for (const f of fs.readdirSync(modulesDir).filter((x) => /\.jsx$/.test(x))) {
      const src = fs.readFileSync(path.join(modulesDir, f), "utf8");
      expect(src, `${f} DEMO badge`).not.toMatch(/color: "#FFFFFF", background: T\.textDisabled/);
      if (src.includes('"DEMO"') || src.includes('tr("common.demo"')) {
        expect(src, `${f} DEMO badge uses themed fill`).toContain("T.demoBadgeBg");
      }
    }
  });

  it("active nav pills use white-text-safe fills, not bright stroke companions", () => {
    expect(read("App.jsx")).toContain("WHITE_TEXT_FILL_SAFE.encounters");
    expect(read("App.jsx")).toContain("WHITE_TEXT_FILL_SAFE.medication");
    expect(read("modules/SHOS_Encounters_Prototype.jsx")).toContain("encountersFill: WHITE_TEXT_FILL_SAFE.encounters");
    expect(read("modules/SHOS_Medication_Dashboard_Prototype.jsx")).toContain("medsBlueFill: WHITE_TEXT_FILL_SAFE.medication");
  });
});
