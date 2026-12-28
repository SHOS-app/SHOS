// exportFolderMemoryGuard.test.js — 28 Dec 2026
// Owner report: "folder access re-requested every time — device/app doesn't
// remember permission was granted." lastExportFolder was saved but never read.
import fs from "fs";
import path from "path";
import { describe, it, expect } from "vitest";

const src = fs.readFileSync(path.resolve(process.cwd(), "src/storage/fileExportHelper.js"), "utf8");

describe("chosen export folder is remembered", () => {
  it("reads lastExportFolder before opening the SAF folder picker", () => {
    expect(src).toContain("prefs.lastExportFolder?.id");
    expect(src.indexOf("prefs.lastExportFolder?.id")).toBeLessThan(src.indexOf("ScopedStoragePlugin.pickFolder()"));
  });

  it("writes directly to the saved folder and only re-picks if that fails", () => {
    expect(src).toMatch(/if \(folder\) \{\s*try \{\s*return await writeToFolder\(folder\);/);
    expect(src).toMatch(/Saved folder no longer writable; re-picking/);
    expect(src).toContain("lastExportFolder: target");
  });
});
