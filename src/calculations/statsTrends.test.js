import { describe, it, expect } from "vitest";
import { getRatingTrendByContact, getMissedDoseTrend, getLocationTrend } from "./statsTrends.js";

const NOW = new Date("2026-12-27T12:00:00.000Z");

describe("getRatingTrendByContact", () => {
  it("averages ratings per primary contact with dated points", () => {
    const rows = [
      { id: "e1", date: "2026-11-01T10:00:00.000Z", attendeeIds: ["c1"], enjoymentRating: "70" },
      { id: "e2", date: "2026-12-01T10:00:00.000Z", attendeeIds: ["c1"], enjoymentRating: "90" },
      { id: "e3", date: "2026-12-20T10:00:00.000Z", attendeeIds: ["c2"], enjoymentRating: "55" },
    ];
    const out = getRatingTrendByContact(rows, [], { now: NOW, resolveContactName: (id) => `Contact ${id}` });
    expect(out[0]).toMatchObject({ id: "c1", name: "Contact c1", avg: 80, count: 2 });
    expect(out[0].byDate.map((p) => p.date)).toEqual(["2026-11-01", "2026-12-01"]);
  });
});

describe("getMissedDoseTrend", () => {
  it("counts scheduled days without a logged dose in stored-frame months", () => {
    const rows = [{
      id: "m1", name: "PrEP", usagePattern: "daily", dosesPerDay: 1,
      startDate: "2026-12-20T00:00:00.000Z",
      logs: [
        { date: "2026-12-20T08:00:00.000Z", type: "dose" },
        { date: "2026-12-22T08:00:00.000Z", type: "dose" },
      ],
    }];
    const out = getMissedDoseTrend(rows, { monthsBack: 2, now: NOW });
    // 20..27 Dec = 8 days, 2 logged => 6 missed; Nov before startDate = 0.
    expect(out.map((b) => b.missed)).toEqual([0, 6]);
  });
});

describe("getLocationTrend", () => {
  it("counts monthly location usage across encounters and clinic visits", () => {
    const enc = [{ id: "e1", date: "2026-12-05T10:00:00.000Z", locationId: "loc_1" }];
    const visits = [{ id: "v1", date: "2026-12-10T10:00:00.000Z", locationId: "loc_1" }];
    const out = getLocationTrend(enc, visits, (id) => `Place ${id}`, { monthsBack: 2, now: NOW });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ id: "loc_1", name: "Place loc_1", total: 2 });
    expect(out[0].byMonth[1].count).toBe(2);
  });
});
