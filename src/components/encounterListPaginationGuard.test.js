// 28 Dec 2026 — paged Encounters rendering guard. The full filtered set must
// stay unwindowed for counts, bulk selection and aria-live announcements; only
// DOM cards are paged, and the pager must be accessible by keyboard/screen
// reader without stranding focus.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const src = fs.readFileSync(path.resolve("src/modules/SHOS_Encounters_Prototype.jsx"), "utf8");

describe("Encounters list pagination contracts", () => {
  it("pages only rendered cards, never the filtered set, with a configurable default", () => {
    expect(src).toMatch(/const PAGE_SIZE = \[20, 40, 80, 160\]\.includes\(encounterPrefs\.encounterPageSize\)/);
    const prefs = fs.readFileSync(path.resolve("src/repositories/appPreferencesRepository.js"), "utf8");
    expect(prefs).toMatch(/encounterPageSize: 40/);
    const settings = fs.readFileSync(path.resolve("src/modules/settings/EncountersSettingsScreen.jsx"), "utf8");
    expect(settings).toMatch(/\[20, 40, 80, 160\]\.map/);
    expect(settings).toMatch(/encounterPageSize: n/);
    expect(src).toMatch(/const pagedVisible = useMemo\(\(\) => visible\.slice\(0, visibleLimit\)/);
    expect(src).toMatch(/groupConsecutive\(pagedVisible,/);
    // Full-set selection, bulk actions and the live count still read `visible`.
    expect(src).toMatch(/setSelectedIds\(selectedIds\.length === visible\.length \? \[\] : visible\.map\(\(e\) => e\.id\)\)/);
    expect(src).toMatch(/\$\{visible\.length\} encounters/);
  });

  it("resets the page on every visible-set change", () => {
    expect(src).toMatch(/useEffect\(\(\) => \{ setVisibleLimit\(PAGE_SIZE\); \}, \[visible, PAGE_SIZE\]\);/);
  });

  it("gives the pager a durable target, live status and focus handoff", () => {
    expect(src).toMatch(/<div id="encounter-list"/);
    expect(src).toMatch(/aria-controls="encounter-list"/);
    expect(src).toMatch(/aria-expanded=\{false\}/);
    expect(src).toMatch(/aria-expanded=\{true\}/);
    expect(src).toMatch(/role="status" aria-live="polite"[^>]*>\{tr\("encounters\.selectedCount"/);
    expect(src).toMatch(/visible\.length > next \? showMoreRef\.current : showLessRef\.current/);
    expect(src).toMatch(/role="status" aria-live="polite"[^>]*>\s*\{tr\("encounters\.showingCount"/);
    // 29 Dec — honest "(continued)" label on a truncated boundary month.
    expect(src).toMatch(/continuedMonthLabel\(group\.key, boundaryNextMonth\)/);
  });
});
