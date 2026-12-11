import { describe, it, expect } from "vitest";
import { groupPositiveTests, groupSites, positiveGroupKey } from "./testingResultGrouping";

const names = new Map([["r_pos", "Positive"], ["r_neg", "Negative"]]);
const test = (id, overrides = {}) => ({
  id, date: "2026-12-01T10:00:00.000Z", resultIds: ["r_pos"],
  organismIds: ["organism_gonorrhoea"], sampleType: [], testingFor: [], ...overrides,
});

describe("positive test display grouping", () => {
  it("groups same-day, same-organism positives at different sites", () => {
    const a = test("t1", { sampleType: ["Oral"] });
    const b = test("t2", { sampleType: ["Anal"] });
    const entries = groupPositiveTests([a, b], names);
    expect(entries).toHaveLength(1);
    expect(entries[0].tests.map((t) => t.id)).toEqual(["t1", "t2"]);
    expect(groupSites(entries[0].tests)).toEqual(["Oral", "Anal"]);
  });

  it("leaves negatives, pending results and single positives alone", () => {
    const pos = test("t1", { sampleType: ["Oral"] });
    const neg = test("t2", { resultIds: ["r_neg"] });
    const pending = test("t3", { resultDate: "2999-01-01T00:00:00.000Z" });
    const entries = groupPositiveTests([pos, neg, pending], names);
    expect(entries).toHaveLength(3);
    expect(entries.every((e) => e.single)).toBe(true);
    expect(positiveGroupKey(pending, names)).toBeNull();
  });

  it("does not merge different days or different organisms", () => {
    const a = test("t1", { sampleType: ["Oral"] });
    const b = test("t2", { date: "2026-12-02T10:00:00.000Z", sampleType: ["Anal"] });
    const c = test("t3", { organismIds: ["organism_chlamydia"], sampleType: ["Anal"] });
    expect(groupPositiveTests([a, b, c], names)).toHaveLength(3);
  });

  it("falls back to testingFor when no organism ids are present", () => {
    const a = test("t1", { organismIds: [], testingFor: ["Gonorrhoea"], sampleType: ["Oral"] });
    const b = test("t2", { organismIds: [], testingFor: ["Gonorrhoea"], sampleType: ["Anal"] });
    expect(groupPositiveTests([a, b], names)).toHaveLength(1);
  });
});
