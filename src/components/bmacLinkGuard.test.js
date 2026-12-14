// bmacLinkGuard.test.js — 14 Dec 2026.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");
const about = read("src/modules/settings/AboutScreen.jsx");

describe("Buy Me a Coffee link", () => {
  it("opens the pseudonymous page externally with no referrer", () => {
    expect(about).toContain('href="https://buymeacoffee.com/shos"');
    expect(about).toMatch(/target="_blank" rel="noreferrer"/);
  });

  it("says no payment details are stored in SHOS", () => {
    expect(about).toContain("SHOS stores no payment details");
    expect(about).toContain('t("about.supportCopy"');
  });

  it("uses a drawn icon, not an emoji", () => {
    expect(about).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(about).not.toMatch(/☕/);
  });

  it("has strings in both locales", () => {
    for (const locale of ["en", "en-US"]) {
      const json = JSON.parse(read(`src/i18n/${locale}.json`));
      expect(json.about.supportTitle).toBe("Support SHOS");
      expect(json.about.bmac).toBe("Buy me a coffee");
    }
  });
});
