// locationsEditorGuard.test.js — 26 Dec 2026 settled design.
// The owner reported filtering/editing/fixing locations as awkward. Settled
// design: LocationsScreen is the single home (browse, type/query filter,
// add/edit/archive with explicit Save/Cancel, linked record tap-through),
// with Manage Lists still available as a registry editor.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");
const screen = read("src/modules/settings/LocationsScreen.jsx");
const editor = read("src/modules/settings/LocationEditor.jsx");

describe("explicit Save/Cancel location editor", () => {
  it("writes only on Save, never on blur", () => {
    expect(editor).toContain("LocationsRepository.update(location.id, payload)");
    expect(editor).toContain("LocationsRepository.create(payload)");
    expect(editor).toContain("onClick={save}");
    expect(editor).toContain("onClick={onCancel}");
    expect(editor).not.toContain("onBlur=");
  });

  it("requires a name and refreshes the directory after saving", () => {
    expect(editor).toContain("if (!name)");
    expect(screen).toContain("setRevision((r) => r + 1)");
    expect(screen).toContain("[revision], []");
  });

  it("hides add/edit/archive under Anonymise mode and confirms archive", () => {
    expect(screen).toContain("{!anonymise && (");
    expect(screen).toContain("confirmingArchiveId");
    expect(screen).toContain("LocationsRepository.archive(id)");
  });
});

describe("type and query filtering in one place", () => {
  it("screen delegates to the pure helper and offers type chips", () => {
    expect(screen).toContain("filterLocationsForDirectory(locations, { type: typeFilter, query })");
    expect(screen).toContain("typeChips");
    expect(screen).toContain('t("locations.allTypes"');
  });
});

describe("both locales carry the editor strings", () => {
  const keys = [
    "addButton", "addOne", "editOne", "editButton", "manageLists", "allTypes",
    "namePlaceholder", "addressPlaceholder", "postcodePlaceholder", "notesPlaceholder",
    "nameRequired", "saveFailed", "savedStatus", "archive", "confirmArchive", "archivedStatus",
  ];
  for (const locale of ["en", "en-US"]) {
    it(`${locale} has every locations editor key`, () => {
      const json = JSON.parse(read(`src/i18n/${locale}.json`));
      for (const key of keys) expect(typeof json.locations[key], `${locale}.locations.${key}`).toBe("string");
    });
  }
});
