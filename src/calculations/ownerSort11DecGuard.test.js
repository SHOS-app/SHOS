import { describe, it, expect } from "vitest";
import { firstInteraction, lastInteraction, contactEncounterSummary, contactEncounterSummaries } from "./encounterCalculations";
import { getMissingKeyContactFields, getMissingRequiredContactFields } from "./contactCalculations";

const encounters = [
  { id: "e1", attendeeIds: ["c1"], date: "2026-01-10T10:00:00.000Z", enjoymentRating: 40 },
  { id: "e2", attendeeIds: ["c1"], date: "2026-06-02T10:00:00.000Z", enjoymentRating: 80 },
];

describe("contact encounter-date sorts", () => {
  it("first and last interaction both come from encounter dates", () => {
    expect(firstInteraction(encounters, "c1")).toBe("2026-01-10T10:00:00.000Z");
    expect(lastInteraction(encounters, "c1")).toBe("2026-06-02T10:00:00.000Z");
    expect(firstInteraction(encounters, "c2")).toBeNull();
  });

  it("both the single and bulk summary carry the same first date", () => {
    expect(contactEncounterSummary(encounters, "c1").firstInteraction).toBe("2026-01-10T10:00:00.000Z");
    expect(contactEncounterSummaries(encounters).get("c1").firstInteraction).toBe("2026-01-10T10:00:00.000Z");
  });
});

describe("incomplete key fields", () => {
  it("counts key-but-optional gaps separately from mandatory ones", () => {
    const contact = { name: "Ash", age: 30, city: "London", bdsmRole: "top", sexualPosition: "top" };
    expect(getMissingRequiredContactFields(contact)).toEqual([]);
    expect(getMissingKeyContactFields(contact)).toEqual(["contactableVia", "relationshipType", "howDidWeMeet", "knownPrepDoxy", "lastTestedDate"]);
  });

  it("an acknowledged record is never reported as missing", () => {
    expect(getMissingKeyContactFields({ markedComplete: true })).toEqual([]);
  });
});
