// quietHours.test.js — 28 Dec 2026: zero-coverage pure rules behind every
// deferred notification. isWithinQuietHours / quietHoursEndAfter had no test
// references anywhere; a wrong midnight-wrap or boundary comparison either
// wakes the owner in the night or silently drops a reminder.
import { describe, it, expect } from "vitest";
import { isWithinQuietHours, quietHoursEndAfter } from "./notificationPreferencesRepository.js";

const at = (day, hh, mm, ss = 0) => new Date(2026, 11, day, hh, mm, ss);
const prefs = (start, end, enabled = true) => ({
  quietHoursEnabled: enabled,
  quietHoursStart: start,
  quietHoursEnd: end,
});

describe("quiet hours window classification", () => {
  it("never applies when disabled", () => {
    expect(isWithinQuietHours(prefs("22:00", "07:00", false), at(28, 23, 30))).toBe(false);
    expect(isWithinQuietHours(prefs("13:00", "15:00", false), at(28, 14, 0))).toBe(false);
  });

  it("treats a zero-length window as off, not always-on", () => {
    expect(isWithinQuietHours(prefs("22:00", "22:00"), at(28, 22, 0))).toBe(false);
    expect(isWithinQuietHours(prefs("00:00", "00:00"), at(28, 3, 0))).toBe(false);
  });

  it("handles a same-day window with inclusive start and exclusive end", () => {
    const p = prefs("13:00", "15:00");
    expect(isWithinQuietHours(p, at(28, 12, 59))).toBe(false);
    expect(isWithinQuietHours(p, at(28, 13, 0))).toBe(true);
    expect(isWithinQuietHours(p, at(28, 14, 59))).toBe(true);
    expect(isWithinQuietHours(p, at(28, 15, 0))).toBe(false);
    expect(isWithinQuietHours(p, at(28, 16, 0))).toBe(false);
  });

  it("handles a midnight-wrapping window (22:00-07:00)", () => {
    const p = prefs("22:00", "07:00");
    expect(isWithinQuietHours(p, at(28, 21, 59))).toBe(false);
    expect(isWithinQuietHours(p, at(28, 22, 0))).toBe(true);
    expect(isWithinQuietHours(p, at(28, 23, 59))).toBe(true);
    expect(isWithinQuietHours(p, at(29, 0, 0))).toBe(true);
    expect(isWithinQuietHours(p, at(29, 6, 59))).toBe(true);
    expect(isWithinQuietHours(p, at(29, 7, 0))).toBe(false);
    expect(isWithinQuietHours(p, at(29, 12, 0))).toBe(false);
  });
});

describe("deferred notification time", () => {
  it("returns the same-day end when it is still ahead", () => {
    const end = quietHoursEndAfter(prefs("13:00", "15:00"), at(28, 14, 10, 30));
    expect(end.getFullYear()).toBe(2026);
    expect(end.getDate()).toBe(28);
    expect(end.getHours()).toBe(15);
    expect(end.getMinutes()).toBe(0);
    expect(end.getSeconds()).toBe(0);
  });

  it("returns the next day's end when the window wraps past midnight", () => {
    const end = quietHoursEndAfter(prefs("22:00", "07:00"), at(28, 23, 30));
    expect(end.getDate()).toBe(29);
    expect(end.getHours()).toBe(7);
    expect(end.getMinutes()).toBe(0);
    const early = quietHoursEndAfter(prefs("22:00", "07:00"), at(29, 2, 15));
    expect(early.getDate()).toBe(29);
    expect(early.getHours()).toBe(7);
  });

  it("advances to the next occurrence when at equals the end instant exactly", () => {
    const p = prefs("22:00", "07:00");
    const end = quietHoursEndAfter(p, at(29, 7, 0, 0));
    expect(end.getDate()).toBe(30);
    expect(end.getHours()).toBe(7);
  });
});
