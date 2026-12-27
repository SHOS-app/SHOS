import { describe, it, expect } from "vitest";
import { lastRatingForEncounter } from "./encounterRatingHelper.js";

describe("lastRatingForEncounter", () => {
  const rows = [
    { id: "e1", date: "2026-11-01T12:00:00.000Z", attendeeIds: ["c1"], enjoymentRating: "70" },
    { id: "e2", date: "2026-12-01T12:00:00.000Z", attendeeIds: ["c1", "c2"], enjoymentRating: "85" },
    { id: "e3", date: "2026-12-20T12:00:00.000Z", attendeeIds: ["c2"], enjoymentRating: "55" },
    { id: "e4", date: "2026-12-24T12:00:00.000Z", attendeeIds: ["c1"], enjoymentRating: "" },
  ];

  it("returns the most recent rating for the primary attendee", () => {
    expect(lastRatingForEncounter(rows, ["c1"])).toBe("85");
    expect(lastRatingForEncounter(rows, ["c2"])).toBe("55");
  });

  it("excludes the record being edited", () => {
    expect(lastRatingForEncounter(rows, ["c1"], "e2")).toBe("70");
  });

  it("returns null when no prior rating exists for that attendee", () => {
    expect(lastRatingForEncounter(rows, ["c999"])).toBeNull();
    expect(lastRatingForEncounter([], ["c1"])).toBeNull();
  });
});
