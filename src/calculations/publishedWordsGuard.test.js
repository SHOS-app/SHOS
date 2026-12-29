// publishedWordsGuard.test.js — prevents the "stale signpost" class of drift:
// wrong version in a bug report, old download URL caption, privacy policy
// pointing at a moved Settings path, or release metadata disagreeing with the
// package version. Source-of-truth based (package.json / known secure URL),
// not a hand-maintained prose list.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import packageJson from "../../package.json";

const read = (p) => fs.readFileSync(path.resolve(p), "utf8");
const exists = (p) => fs.existsSync(path.resolve(p));

const SECURE_APK = "https://github.com/SHOS-app/SHOS/releases/download/secure/SHOS-secure.apk";

describe("published words and release surfaces stay in step", () => {
  it("version metadata agrees with package.json", () => {
    const v = JSON.parse(read("public/version.json"));
    expect(v.version).toBe(packageJson.version);
    const lock = JSON.parse(read("package-lock.json"));
    expect(lock.version).toBe(packageJson.version);
    expect(lock.packages?.[""]?.version).toBe(packageJson.version);
  });

  it("user-facing version/report surfaces derive the version, not a hardcoded old one", () => {
    const errorLog = read("src/modules/settings/ErrorLogScreen.jsx");
    expect(errorLog).toContain("__APP_VERSION__");
    expect(errorLog).not.toMatch(/Version: 0\.\d+\.\d+/);
    // AboutScreen may use package.json import; either form is fine as long as
    // the displayed version is not hardcoded.
    const about = read("src/modules/settings/AboutScreen.jsx");
    expect(about).not.toMatch(/>\s*0\.\d+\.\d+\s*</);
  });

  it("download surfaces point at the secure APK, never the frozen latest/SHOS.apk", () => {
    for (const file of [
      "src/modules/settings/ShareScreen.jsx",
      "src/modules/settings/AboutScreen.jsx",
      "src/storage/updateCheckService.js",
      "public/landing.html",
      "public/share.html",
      "README.md",
    ]) {
      const src = read(file);
      expect(src, `${file} still references frozen latest/SHOS.apk`).not.toMatch(/releases\/download\/latest\/SHOS\.apk/);
    }
    const share = read("src/modules/settings/ShareScreen.jsx");
    expect(share).toContain(SECURE_APK);
    // The visible caption must name the same secure target as the actual link.
    expect(share).toContain("github.com/SHOS-app/SHOS/releases/download/secure/SHOS-secure.apk");
  });

  it("privacy policy points at real Settings paths and current disclosure", () => {
    const pp = read("public/privacy-policy.html");
    expect(pp).not.toContain("Settings → Developer tools → Reset all app data");
    expect(pp).toMatch(/Advanced \/ diagnostics/);
    expect(pp).toMatch(/Reset all app data/);
    expect(pp).not.toMatch(/Last updated:\s*9 December 2026/);
    expect(pp).toMatch(/Last updated:\s*\d{1,2} December 2026|\d{4}-\d{2}-\d{2}|2026/);
  });

  it("public help page covers guide, privacy, safe error reporting and FAQ", () => {
    expect(exists("public/help.html"), "public/help.html missing").toBe(true);
    const help = read("public/help.html");
    for (const marker of ['id="start"', 'id="guide"', 'id="privacy"', 'id="report"', 'id="faq"', 'id="trouble"']) {
      expect(help, `help page missing ${marker}`).toContain(marker);
    }
    expect(help).toContain("nothing is sent automatically");
    expect(help).toContain("Never include personal health data");
    expect(help).toContain("Advanced / diagnostics");
    expect(help).toContain("./privacy-policy.html");
    // Discoverability: install, share and README must link to it.
    expect(read("public/landing.html")).toContain("./help.html");
    expect(read("public/share.html")).toContain("./help.html");
    expect(read("README.md")).toContain("public/help.html");
  });

  it("GitHub front door exists (README links, licence, security, issue templates)", () => {
    const readme = read("README.md");
    for (const needle of ["docs/USER-GUIDE.md", "docs/GLOSSARY.md", "public/privacy-policy.html", SECURE_APK]) {
      expect(readme, `README missing ${needle}`).toContain(needle);
    }
    // Landing page: either the file path or the live web app URL is acceptable.
    expect(
      readme.includes("public/landing.html") || readme.includes("SHOS-app.github.io/SHOS"),
      "README missing landing page / web app link",
    ).toBe(true);
    for (const file of ["LICENSE", "SECURITY.md", ".github/ISSUE_TEMPLATE/bug_report.md", ".github/ISSUE_TEMPLATE/config.yml", ".github/pull_request_template.md"]) {
      expect(exists(file), `missing ${file}`).toBe(true);
    }
    const sec = read("SECURITY.md");
    expect(sec).toMatch(/adminshos@gmail\.com/);
    expect(sec).toMatch(/Do \*\*not\*\* open a public GitHub issue/);
  });
});
