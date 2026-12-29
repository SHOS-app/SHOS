// testingListPaginationGuard.test.js — 29 Dec 2026. The Testing list was the
// last measured unbounded long list (200 rows / 1,730 DOM nodes on the 1,000-
// encounter volume fixture). It now uses the same visual-only paging contract
// as Encounters: full set for counts/search/bulk actions, bounded DOM slice,
// configurable 20/40/80/160 default, accessible Show more/less. Also pins the
// Home marker case-insensitivity fix in longevity-sim (CSS uppercase turned a
// 23 ms render into a false 15,021 ms timeout).
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (p) => fs.readFileSync(path.resolve(p), "utf8");

describe("Testing list pagination contracts", () => {
  it("pages only rendered rows with a sanitised configurable default", () => {
    const src = read("src/modules/SHOS_Testing_Prototype.jsx");
    expect(src).toMatch(/const PAGE_SIZE = \[20, 40, 80, 160\]\.includes\(prefs\.testingPageSize\) \? prefs\.testingPageSize : 40/);
    expect(read("src/repositories/appPreferencesRepository.js")).toMatch(/testingPageSize: 40/);
    const settings = read("src/modules/settings/HealthcareSettingsScreen.jsx");
    expect(settings).toMatch(/\[20, 40, 80, 160\]\.map/);
    expect(settings).toMatch(/testingPageSize: n/);
    expect(src).toMatch(/const pagedEntries = useMemo\(\(\) => entries\.slice\(0, visibleLimit\)/);
    expect(src).toMatch(/groupConsecutive\(pagedEntries,/);
    expect(src).toMatch(/\{pagedEntries\.map\(renderEntry\)\}/);
    // Full-set selection and bulk actions still read `sorted`, never pagedEntries.
    expect(src).toMatch(/selectedIds\.length === sorted\.length \? \[\] : sorted\.map\(\(t\) => t\.id\)/);
    expect(src).toMatch(/useEffect\(\(\) => \{ setVisibleLimit\(PAGE_SIZE\); \}, \[entries, PAGE_SIZE\]\);/);
  });

  it("gives the pager a durable target, live status and focus handoff", () => {
    const src = read("src/modules/SHOS_Testing_Prototype.jsx");
    expect(src).toMatch(/<div id="testing-list"/);
    expect(src).toMatch(/aria-controls="testing-list"/);
    expect(src).toMatch(/aria-expanded=\{false\}/);
    expect(src).toMatch(/aria-expanded=\{true\}/);
    expect(src).toMatch(/entries\.length > next \? showMoreRef\.current : showLessRef\.current/);
    expect(src).toMatch(/role="status" aria-live="polite"[^>]*>\s*\{tr\("testing\.showingCount"/);
    expect(src).toMatch(/continuedMonthLabel\(group\.key, boundaryNextMonth\)/);
  });

  it("longevity measures Home with a case-insensitive marker and bounds both lists", () => {
    const sim = read("scripts/longevity-sim.cjs");
    expect(sim).toMatch(/\/status at a glance\/i\.test\(document\.body\.innerText/);
    expect(sim).toMatch(/homeRenderMs < 5000/);
    expect(sim).toMatch(/long Testing list renders one bounded page/);
    expect(sim).toMatch(/Showing 40 of 200 tests/i);
  });
});
