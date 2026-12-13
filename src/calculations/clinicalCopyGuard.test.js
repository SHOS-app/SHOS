import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (p) => readFileSync(join(process.cwd(), p), "utf8");

describe("non-clinical wording", () => {
  it("DoxyPEP copy defers to the user's own clinician", () => {
    const src = read("src/calculations/doxyPepSync.js");
    expect(src).toContain("Always take as agreed with your medical team/doctor.");
    expect(src).not.toMatch(/take your DoxyPEP dose/i);
    // 13 Dec: name the medicine and state two facts only — no window
    // arithmetic and no instruction to take a dose.
    expect(src).toContain("DoxyPEP — first eligible activity:");
    expect(src).toContain("no DoxyPEP dose logged since this");
    expect(src).not.toContain("Around 72 hours from the first qualifying activity");
  });

  it("retest copy is a discussion prompt, not an instruction", () => {
    const src = read("src/calculations/testingReminderSync.js");
    expect(src).toContain("discuss retest timing with your clinic");
    expect(src).not.toMatch(/Routine retest suggested around now/i);
  });

  it("the quick-add logs a dose rather than telling the user to take one", () => {
    const src = read("src/modules/SHOS_Home_Prototype.jsx");
    expect(src).toContain('label="Log a DoxyPEP dose"');
    expect(src).not.toContain('label="Take DoxyPEP now"');
  });
});
