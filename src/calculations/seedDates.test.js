import { describe, it, expect } from "vitest";
import { daysAgoAsStored, daysAgoAsStoredDate } from "./seedDates.js";
import { localDayKey } from "./dateInputHelpers.js";

describe("seed dates use local wall-clock days", () => {
  it("returns a fake-UTC string whose digits are the local day n days ago", () => {
    const expected = localDayKey(new Date(Date.now() - 2 * 86400000));
    expect(daysAgoAsStoredDate(2)).toBe(expected);
    expect(daysAgoAsStored(2, 9, 30)).toBe(`${expected}T09:30:00.000Z`);
  });

  it("never emits a real UTC instant with a shifted calendar day", () => {
    const value = daysAgoAsStored(60, 8, 30);
    expect(value).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\.000Z$/);
    expect(value.slice(0, 10)).toBe(localDayKey(new Date(Date.now() - 60 * 86400000)));
  });
});
