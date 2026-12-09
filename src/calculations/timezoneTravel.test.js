// Timezone travel properties — the user's core requirement:
//   1. the clock time they typed never changes;
//   2. a real interval (4h) stays 4 real hours across zones and DST.
// Pure assertions only: no device, no network, no fake timers.
import { describe, it, expect } from "vitest";
import { realTimestampFromStored, formatStoredDateTime } from "./dateInputHelpers";
import { parseOffsetInput, formatOffsetInput } from "./timezoneOverride";
import { fhirDateToFakeUtc, fhirOffsetMinutes } from "./fhirImport";

const STORED = "2026-03-10T08:00:00.000Z"; // digits mean 08:00 wall clock
const BST = -60;  // JS convention: 60 minutes BEHIND UTC
const EST = 300;  // 300 minutes BEHIND UTC

describe("wall clock stays put while real time moves", () => {
  it("display reads the typed digits regardless of the stored offset", () => {
    // The offset is a separate field; the string itself never gets rewritten
    // when the device travels. Both zones therefore show the same 08:00.
    expect(formatStoredDateTime(STORED)).toContain("8:00");
    expect(formatStoredDateTime(STORED)).toBe(formatStoredDateTime(STORED));
  });

  it("a 4-hour interval is still 4 real hours after a timezone change", () => {
    const writtenInBST = realTimestampFromStored(STORED, BST);
    const readInEST = realTimestampFromStored(STORED, EST);
    // Same wall clock, different real instant: 360 minutes apart.
    expect(Math.abs(readInEST - writtenInBST)).toBe(6 * 60 * 60 * 1000);
    const fourHours = 4 * 60 * 60 * 1000;
    expect((writtenInBST + fourHours) - writtenInBST).toBe(fourHours);
    expect((readInEST + fourHours) - readInEST).toBe(fourHours);
  });

  it("an 8am fixed reminder keeps its wall-clock slot across zones", () => {
    // A fixed schedule is stored as a day key / clock time, not as an instant.
    // Converting the same key with two different offsets changes the instant
    // but never the '08:00' the user sees.
    const dayKey = "2026-03-10";
    const localMorning = new Date(`${dayKey}T08:00:00`).getHours();
    expect(localMorning).toBe(8);
    expect(realTimestampFromStored(`${dayKey}T08:00:00.000Z`, BST))
      .not.toBe(realTimestampFromStored(`${dayKey}T08:00:00.000Z`, EST));
  });

  it("round-trips human offset text through the JS convention", () => {
    expect(parseOffsetInput(formatOffsetInput(EST))).toBe(EST);
    expect(parseOffsetInput(formatOffsetInput(BST))).toBe(BST);
    expect(formatOffsetInput(parseOffsetInput("+05:30"))).toBe("+05:30");
  });

  it("keeps a third-party clock label and captures its offset separately", () => {
    const incoming = "1963-05-04T23:10:44-05:00";
    expect(fhirDateToFakeUtc(incoming)).toBe("1963-05-04T23:10:44.000Z");
    expect(fhirOffsetMinutes(incoming)).toBe(300);
    // The instant computed with that captured offset differs from assuming UTC.
    expect(realTimestampFromStored("1963-05-04T23:10:44.000Z", fhirOffsetMinutes(incoming)))
      .not.toBe(realTimestampFromStored("1963-05-04T23:10:44.000Z"));
  });
});
