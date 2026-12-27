// activeDotCvdGuard.test.js — 27 Dec 2026 colourblind/dark-mode nav dot.
// The acknowledged-outstanding dot used light-mode-only ACTION.gold as a
// meaning-bearing filled circle: ~3:1 on dark surfaces, outside the CVD
// preset, and hue-only against filled healthcare status dots. It now has a
// dark companion, a CVD preset value, and a hollow-ring shape cue.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ACTION, NEUTRAL_DARK } from "../calculations/designTokens";
import { CVD_SAFE_PALETTE } from "../repositories/moduleColorRepository";

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");

function lum(hex) {
  const c = hex.replace("#", "").match(/../g)
    .map((x) => parseInt(x, 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe("active dot colour and shape under CVD and dark mode", () => {
  it("dark gold clears 4.5:1 on the dark nav surface", () => {
    expect(contrast(ACTION.goldDark, NEUTRAL_DARK.surface)).toBeGreaterThan(4.5);
  });

  it("CVD preset owns a gold clearing 3:1 on white, distinct from CVD red", () => {
    expect(CVD_SAFE_PALETTE.gold).toBeTruthy();
    expect(contrast(CVD_SAFE_PALETTE.gold, "#FFFFFF")).toBeGreaterThan(3);
    expect(CVD_SAFE_PALETTE.gold).not.toBe(CVD_SAFE_PALETTE.actionRed);
  });

  it("the nav dot uses the dark token and a hollow ring, not another filled dot", () => {
    const app = read("src/App.jsx");
    expect(app).toContain("background: \"transparent\", border: `2px solid ${darkMode ? ACTION.goldDark : ACTION.gold}`");
    expect(app).not.toContain("background: ACTION.gold, border:");
  });
});
