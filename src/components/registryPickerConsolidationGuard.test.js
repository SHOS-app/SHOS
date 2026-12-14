// registryPickerConsolidationGuard.test.js — 14 Dec 2026.
// The four registry pickers had the same bug-prone logic copied four times.
// That logic now lives in useRegistryPicker; presentation stays local because
// each module has its own accent and copy. This guard pins both halves.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");
const MODULES = [
  "src/modules/SHOS_Contacts_Prototype.jsx",
  "src/modules/SHOS_Encounters_Prototype.jsx",
  "src/modules/SHOS_MyProfile_Prototype.jsx",
  "src/modules/SHOS_Testing_Prototype.jsx",
];

describe("registry picker consolidation", () => {
  it("the shared hook owns the logic; modules keep only presentation wrappers", () => {
    const hook = read("src/components/useRegistryPicker.js");
    expect(hook).toMatch(/export function useRegistryPicker\(/);
    for (const file of MODULES) {
      const src = read(file);
      const start = src.indexOf("function RegistryTagPicker(");
      expect(start, `${file} lost its presentation wrapper`).toBeGreaterThan(-1);
      const ret = src.indexOf("  return (", start);
      const wrapper = src.slice(start, ret);
      // A thin local wrapper is expected — it renders that module's own
      // accent/copy. What must not remain is the duplicated logic itself.
      expect(wrapper, `${file} still loads entries locally`).not.toContain("const allEntries = useLoadedMemo");
      expect(wrapper, `${file} still commits locally`).not.toContain("const commitDraft = async");
      expect(wrapper, `${file} does not use the shared hook`).toContain("useRegistryPicker(");
    }
  });

  it("each module keeps its own presentation tokens", () => {
    expect(read(MODULES[0])).toContain("T.contactsTeal");
    expect(read(MODULES[1])).toContain("T.encountersPink");
    expect(read(MODULES[2])).toContain("T.contactsTeal");
    expect(read(MODULES[3])).toContain("T.healthcare");
  });

  it("the per-module behaviour flags are still passed", () => {
    expect(read(MODULES[0])).toContain("extractRole: true");
    expect(read(MODULES[1])).toContain("sortByUsageFlag: true");
    expect(read(MODULES[3])).toContain("suggestClosest: true");
    expect(read(MODULES[3])).toContain("normalizeInput: false");
  });
});
