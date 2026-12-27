// iconTargetSizeGuard.test.js — 27 Dec 2026 a11y pass (WCAG 2.5.8 / 3.2.6).
// Five tap-to-reveal info affordances had 12–20px hit targets against the
// 24px AA minimum; the Home ring buttons were 18px on mobile (10px icon +
// 4px padding). All now use 24px+ hit areas with matching negative margins so
// the visual layout is unchanged.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");

describe("WCAG 2.5.8 info affordance target sizes", () => {
  it("Home ring info buttons use 8px padding around a 10px icon", () => {
    const home = read("src/modules/SHOS_Home_Prototype.jsx");
    expect(home.match(/padding: 8, margin: "-8px 0 -8px 1px"/g) || []).toHaveLength(2);
    expect(home).not.toContain('padding: 4, margin: "-4px 0 -4px 1px"');
  });

  it("JargonNote, HivStatusNote and SymptomSelfCareNote use 6px around a 12px icon", () => {
    for (const file of [
      "src/components/JargonNote.jsx",
      "src/components/HivStatusNote.jsx",
      "src/components/SymptomSelfCareNote.jsx",
    ]) {
      const src = read(file);
      expect(src, file).toContain("padding: 6");
      expect(src, file).toContain('margin: "-6px 0 0 -6px"');
      expect(src, file).toContain("<InfoIcon size={12}");
    }
  });
});

describe("WCAG 3.2.6 consistent help", () => {
  it("Settings keeps Guide and Glossary in a fixed relative order", () => {
    const settings = read("src/modules/SHOS_Settings_Prototype.jsx");
    const guide = settings.indexOf('<SettingsRow icon={Compass} label="Guide"');
    const glossary = settings.indexOf('<SettingsRow icon={BookOpen} label="Glossary"');
    expect(guide).toBeGreaterThan(glossary);
  });
});
