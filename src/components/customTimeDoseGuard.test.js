// customTimeDoseGuard.test.js — 27 Dec 2026 retroactive dose logging.
// Both batch and individual dose actions now accept a literal wall-clock
// datetime-local value, converted to the app's fake-UTC stored format with
// the write-time offset so a 2-hours-ago catch-up never shifts with BST.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { storedDateTimeFromLocalInput, isFutureStoredDateTime, realTimestampFromStored } from "../calculations/dateInputHelpers";

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");

describe("storedDateTimeFromLocalInput", () => {
  it("preserves literal wall-clock digits in fake-UTC stored format", () => {
    expect(storedDateTimeFromLocalInput("2026-12-27T04:15")).toBe("2026-12-27T04:15:00.000Z");
    expect(storedDateTimeFromLocalInput("2026-12-27T04:15:33")).toBe("2026-12-27T04:15:00.000Z");
  });

  it("rejects empty or malformed inputs instead of inventing a date", () => {
    expect(storedDateTimeFromLocalInput("")).toBeNull();
    expect(storedDateTimeFromLocalInput(null)).toBeNull();
    expect(storedDateTimeFromLocalInput("not-a-date")).toBeNull();
  });

  it("flags future times so a retroactive log cannot be dated tomorrow", () => {
    const iso = storedDateTimeFromLocalInput("2026-12-27T04:15");
    const realMs = realTimestampFromStored(iso);
    expect(isFutureStoredDateTime(iso, new Date(realMs - 1000))).toBe(true);
    expect(isFutureStoredDateTime(iso, new Date(realMs + 1000))).toBe(false);
  });
});

describe("batch and individual custom-time wiring", () => {
  it("Home and Dashboard batch loggers accept a custom timestamp", () => {
    expect(read("src/modules/SHOS_Home_Prototype.jsx")).toContain("const logAllDueDailyMeds = async (customDateTime = null)");
    expect(read("src/modules/SHOS_Medication_Dashboard_Prototype.jsx")).toContain("const logAllDaily = async (customDateTime = null)");
  });

  it("individual Dashboard dose logging accepts a custom timestamp", () => {
    const src = read("src/modules/SHOS_Medication_Dashboard_Prototype.jsx");
    expect(src).toContain("const logDose = async (id, customDateTime = null)");
    expect(src).toContain("onLogDose(med.id, iso)");
    expect(src).toContain("Log dose at custom time");
  });
});
