// 28 Dec 2026 — duplicate-field / duplicate-entry consolidation guard.
//
// Owner clarification: "redundancy" meant duplicate fields and two entries for
// the same concept, not backup copies. This pins the three low-risk fixes that
// removed genuine duplicates users could see or edit:
//   1. Testing's sampleType seed list had both "Mouth swab" and "Throat swab".
//   2. "injectionSite" was a dead editable option list duplicating the free-text
//      injection-site input on the Vaccinations dose form.
//   3. The dose-reminders ON/OFF switch appeared on two screens for one pref.
import { describe, it, expect, beforeEach, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

const mockStore = new Map();
vi.mock("../storage/storageAdapter", () => ({
  localStorageAdapter: {
    load: vi.fn((key, fallback) => (mockStore.has(key) ? mockStore.get(key) : fallback)),
    save: vi.fn((key, value) => { mockStore.set(key, JSON.parse(JSON.stringify(value))); return true; }),
  },
}));

describe("duplicate option entries and fields", () => {
  beforeEach(() => mockStore.clear());

  it("seeds one specimen for a mouth/throat swab and no dead injectionSite list", async () => {
    const repo = await import("../repositories/customOptionListsRepository.js");
    const sample = await repo.CustomOptionListsRepository.get("sampleType");
    expect(sample.filter((v) => v === "Throat swab")).toHaveLength(1);
    expect(sample).not.toContain("Mouth swab");
    expect(repo.OPTION_LIST_LABELS.injectionSite).toBeUndefined();
    expect(repo.OPTION_LIST_ICONS.injectionSite).toBeUndefined();
    expect(repo.CustomOptionListsRepository.getAllListNames()).not.toContain("injectionSite");
  });

  it("consolidates frozen stored lists and test records on an existing install", async () => {
    const { runOptionListDedupeMigration, CustomOptionListsRepository } = await import("../repositories/customOptionListsRepository.js");
    await CustomOptionListsRepository.replaceAll({
      sampleType: ["Blood", "Throat swab", "Mouth swab"],
      injectionSite: ["Deltoid", "Gluteal", "Other"],
    });
    mockStore.set("shos_tests", [
      { id: "t1", sampleType: ["Mouth swab", "Throat swab", "Urine"] },
      { id: "t2", sampleType: ["Blood"] },
    ]);

    expect(await runOptionListDedupeMigration()).toBe(true);
    expect(await CustomOptionListsRepository.get("sampleType")).toEqual(["Blood", "Throat swab"]);
    expect(CustomOptionListsRepository.getAllListNames()).not.toContain("injectionSite");
    expect(mockStore.get("shos_tests")[0].sampleType).toEqual(["Throat swab", "Urine"]);
    expect(mockStore.get("shos_tests")[1].sampleType).toEqual(["Blood"]);
    // Idempotent: a second boot does not rewrite anything.
    expect(await runOptionListDedupeMigration()).toBe(false);
  });

  it("keeps exactly one editable dose-reminders ON/OFF control", () => {
    const med = fs.readFileSync(path.resolve("src/modules/SHOS_Medication_Dashboard_Prototype.jsx"), "utf8");
    const notif = fs.readFileSync(path.resolve("src/modules/settings/NotificationsScreen.jsx"), "utf8");
    expect(med).not.toMatch(/role="switch"[^>]*aria-label="Dose reminders"/);
    expect(med).toContain("doseRemindersManagedInNotifications");
    expect(notif).toContain("toggleMed");
  }, 30_000);
});
