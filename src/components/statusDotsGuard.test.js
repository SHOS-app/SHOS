// statusDotsGuard.test.js — 27 Dec 2026 status-dot standardisation.
// DESIGN-MANUAL.md 10.3: one meaning ("does this need action"), one 8px dot
// across Healthcare list/detail rows. Contacts keeps its separate
// active/inactive dot + info affordance by design.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), "src/modules", p), "utf8");

describe("8px status dots across healthcare lists and details", () => {
  for (const file of [
    "SHOS_Testing_Prototype.jsx", "SHOS_Vaccinations_Prototype.jsx",
    "SHOS_SymptomLog_Prototype.jsx", "SHOS_Timeline_Prototype.jsx",
    "SHOS_ClinicVisits_Prototype.jsx",
  ]) {
    it(`${file} has no 10px status dot`, () => {
      expect(read(file)).not.toMatch(/width: 10, height: 10, borderRadius: radius\.full, background:/);
    });
  }
});

describe("Clinic visits and Vaccinations close the documented dot/age gaps", () => {
  it("Clinic visits renders one status dot for positive, follow-up due, future and completed", () => {
    const src = read("SHOS_ClinicVisits_Prototype.jsx");
    expect(src).toContain("reviewStatusFor(v)");
    expect(src).toContain('review.state === "overdue" || review.state === "due-soon"');
    expect(src).toContain("v.isFutureAppointment ? T.healthcare");
    expect(src).toContain(": T.textDisabled");
  });

  it("Vaccinations fades older doses with an Older dose pill without changing dot meaning", () => {
    const src = read("SHOS_Vaccinations_Prototype.jsx");
    expect(src).toContain("isRecentVaccination");
    expect(src).toContain("Older dose");
    expect(src).toContain("opacity: isOlder ? 0.5 : 1");
  });
});
