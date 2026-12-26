// earlyDoseReminderGuard.test.js — 26 Dec 2026 owner feedback.
// Two coupled defects, both invisible to unit tests that hand-write a med
// without its dose logs or call the sync without a live notification:
//   1. A daily 04:00 dose taken early on day 2 still left day 2's 04:00
//      reminder scheduled (fixedModeDueSlot anchored to the wrong day).
//   2. Tapping "Take" on one individual medication in a multi-med due
//      notification could leave the old body naming the consumed medication
//      on screen, because the fixed-id scheduling branch returned early when
//      the due instance had already been announced in this process.
// The first test drives the REAL repositories through the REAL sync so both
// the calculation and the cancellation are checked end to end.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const mockStore = new Map();
// Repositories import with the .js extension; mock both specifiers so the
// real encrypted storageAdapter (which needs an unlocked vault) is not used.
// Return the object itself, not a JSON string: repositories spread load()'s
// result directly, and a string spreads into indexed characters.
vi.mock("../storage/storageAdapter", () => ({
  localStorageAdapter: {
    load: vi.fn((key, fallback) => (mockStore.has(key) ? mockStore.get(key) : fallback)),
    save: vi.fn((key, value) => { mockStore.set(key, value); return true; }),
  },
}));
vi.mock("../storage/storageAdapter.js", () => ({
  localStorageAdapter: {
    load: vi.fn((key, fallback) => (mockStore.has(key) ? mockStore.get(key) : fallback)),
    save: vi.fn((key, value) => { mockStore.set(key, value); return true; }),
  },
}));

vi.mock("../storage/notificationService", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    registerNotificationActionTypes: vi.fn(async () => {}),
    cancelNotification: vi.fn(async () => {}),
    scheduleNotification: vi.fn(async () => {}),
  };
});

vi.mock("./widgetBridgeUpdate", () => ({ sendWidgetUpdate: vi.fn(async () => {}) }));
vi.mock("./widgetBridge", () => ({ getWidgetBridge: vi.fn(async () => null) }));

import { MedicationRepository } from "../repositories/medicationRepository";
import { LogRepository } from "../repositories/logRepository";
import { MedicationPreferencesRepository } from "../repositories/medicationPreferencesRepository";
import { getDailyMedsState, syncMedicationReminders } from "./medicationReminderSync";
import { scheduleNotification, cancelNotification, NOTIFICATION_IDS } from "../storage/notificationService";

const stored = (day, hhmm) => `${day}T${hhmm}:00.000Z`;

beforeEach(async () => {
  mockStore.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-02T02:30:00.000Z"));
  vi.mocked(scheduleNotification).mockClear();
  vi.mocked(cancelNotification).mockClear();
  await MedicationRepository.replaceAll([{
    id: "med_daily",
    name: "PrEP",
    usagePattern: "daily",
    dosesPerDay: 1,
    unitsPerDose: 1,
    scheduledTimes: ["04:00"],
    isArchived: false,
  }]);
  await LogRepository.replaceAll([
    { id: "log_1", medicationId: "med_daily", type: "dose", delta: -1, date: stored("2026-10-01", "04:00") },
    { id: "log_2", medicationId: "med_daily", type: "dose", delta: -1, date: stored("2026-10-02", "02:00") },
  ]);
  await MedicationPreferencesRepository.updatePreferences({ doseRemindersEnabled: true, reminderTimingMode: "fixed" });
});

// Do NOT call vi.restoreAllMocks() here: it strips the implementation from
// module-level vi.fn() mocks after the first test, making storage.save a
// silent no-op for every later test. mockClear() in beforeEach is enough.
afterEach(() => { vi.useRealTimers(); });

describe("an early daily dose cancels that day's reminder", () => {
  it("moves the due state past day 2 and schedules day 3's slot, not day 2's", async () => {
    const state = await getDailyMedsState();
    expect(state.due).toHaveLength(0);
    expect(state.upcoming).toHaveLength(1);
    // Assert local wall clock, not a UTC string: the machine runs BST in
    // October, so 04:00 local is 03:00Z. A UTC literal would only pass on a
    // UTC host, which is exactly the timezone trap this repo guards against.
    const next = new Date(state.upcoming[0].unlockAt);
    expect(next.getDate()).toBe(3);
    expect(next.getHours()).toBe(4);

    await syncMedicationReminders();
    expect(scheduleNotification).toHaveBeenCalledTimes(1);
    const at = new Date(scheduleNotification.mock.calls[0][0].at);
    expect(at.getDate()).toBe(3);
    expect(at.getHours()).toBe(4);
  });
});

describe("taking an individual medication withdraws the current due notification", () => {
  it("explicitly cancels the fixed-id notification when replaceExisting is set", async () => {
    await syncMedicationReminders(true);
    expect(cancelNotification).toHaveBeenCalledWith(NOTIFICATION_IDS.medicationReminder);
  });

  it("leaves an active snooze's notification owned by the snooze", async () => {
    await MedicationPreferencesRepository.snoozeDose("med_daily", 30);
    expect((await MedicationPreferencesRepository.getPreferences()).snoozedDoseUntil).toHaveProperty("med_daily");
    await syncMedicationReminders(true);
    expect(cancelNotification).not.toHaveBeenCalled();
  });

  it("every dose write, undo, redo, correction and medication-record write replaces the due notification", () => {
    const src = readFileSync(path.join(process.cwd(), "src/modules/SHOS_Medication_Dashboard_Prototype.jsx"), "utf8");
    expect(src.match(/await syncMedicationReminders\(true\);/g) || []).toHaveLength(13);
    for (const fn of ["undoDelete", "redoDelete", "triggerDelete", "saveMedication", "createMedication", "archiveMedication", "unarchiveMedication"]) {
      const start = src.indexOf(`const ${fn} = `);
      expect(start, `${fn} missing`).toBeGreaterThan(-1);
      const body = src.slice(start, start + 1200);
      expect(body, `${fn} does not resync reminders`).toContain("await syncMedicationReminders(true)");
    }
  });

  it("Home quick-adds and DoxyPEP's own dose action also replace the due notification", () => {
    const home = readFileSync(path.join(process.cwd(), "src/modules/SHOS_Home_Prototype.jsx"), "utf8");
    expect(home.match(/await syncMedicationReminders\(true\);/g) || []).toHaveLength(2);
    const doxy = readFileSync(path.join(process.cwd(), "src/calculations/doxyPepSync.js"), "utf8");
    const fn = doxy.slice(doxy.indexOf("export async function handleTakeDoxyDose"), doxy.indexOf("export async function handleSnoozeDoxy"));
    expect(fn).toContain("await syncMedicationReminders(true)");
    expect(fn).toContain("syncRefillReminder()");
  });

  it("Mark collected writes a fake-UTC refill log with its timezone offset", () => {
    const refill = readFileSync(path.join(process.cwd(), "src/calculations/refillReminderSync.js"), "utf8");
    const fn = refill.slice(refill.indexOf("export async function handleMarkRefillCollected"), refill.indexOf("export async function handleUndoRefillRequest"));
    expect(fn).toContain("date: nowAsStoredDateTime()");
    expect(fn).toContain("tzOffsetMinutes: currentTimezoneOffsetMinutes()");
    expect(fn).not.toContain("new Date().toISOString()");
  });
});
