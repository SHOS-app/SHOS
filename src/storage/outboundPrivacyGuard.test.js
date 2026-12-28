// outboundPrivacyGuard.test.js — 13 Dec 2026.
// Appropriateness challenge verdict: do NOT add an outbound-log screen or a
// new repository. Instead harden the EXISTING privacy promise: outbound URLs
// must be used for the request only, never stored or logged. Anti-vacuity
// checks prove the guarded files still contain the real call sites.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");
const FILES = [
  "src/storage/locationService.js",
  "src/storage/updateCheckService.js",
  "src/modules/settings/ErrorLogScreen.jsx",
  "src/App.jsx",
];
const sources = Object.fromEntries(FILES.map((f) => [f, read(f)]));
const all = FILES.map((f) => sources[f]).join("\n");

describe("outbound request URLs are never persisted", () => {
  it("the real call sites still exist (anti-vacuity)", () => {
    expect((all.match(/\bfetch\s*\(/g) || []).length).toBeGreaterThanOrEqual(6);
    expect(sources["src/storage/locationService.js"]).toContain("nominatim.openstreetmap.org");
    expect(sources["src/storage/locationService.js"]).toContain("api.postcodes.io");
    expect(sources["src/storage/updateCheckService.js"]).toContain("RELEASE_API_URL");
  });

  it("no outbound file writes a URL, endpoint or request input into storage", () => {
    for (const [file, src] of Object.entries(sources)) {
      expect(src, `${file} stores a request URL`).not.toMatch(
        /(?:setItem|save|addEntry)\s*\([^)\n]*\b(?:url|endpoint|href|res\.url|input\.toString)\b/i
      );
    }
  });

  it("no outbound file logs the URL or the user's endpoint", () => {
    for (const [file, src] of Object.entries(sources)) {
      expect(src, `${file} logs a request URL`).not.toMatch(
        /console\.(?:log|info|warn|error|debug)\s*\([^)\n]*\b(?:url|endpoint|href)\b/i
      );
    }
  });

  it("the user-set report endpoint is HTTPS-gated behaviourally, and sends only the message", async () => {
    const { resolveReportEndpoint } = await import("../calculations/reportEndpoint.js");
    expect(resolveReportEndpoint("https://example.com/report")?.href).toBe("https://example.com/report");
    expect(resolveReportEndpoint("  https://example.com/report  ")?.href).toBe("https://example.com/report");
    expect(resolveReportEndpoint("http://example.com/report")).toBeNull();
    expect(resolveReportEndpoint("httpx://example.com/report")).toBeNull();
    expect(resolveReportEndpoint("javascript:alert(1)")).toBeNull();
    expect(resolveReportEndpoint("not a url")).toBeNull();
    expect(resolveReportEndpoint("")).toBeNull();
    const src = sources["src/modules/settings/ErrorLogScreen.jsx"];
    expect(src).toMatch(/resolveReportEndpoint\(endpoint\)/);
    expect(src).toMatch(/body: JSON\.stringify\(\{ message: trimmed \}\)/);
  });

  it("coordinates and postcodes stay in the request, not in a stored value", () => {
    const src = sources["src/storage/locationService.js"];
    expect(src).toMatch(/reverse\?lat=\$\{latitude\}&lon=\$\{longitude\}/);
    expect(src).not.toMatch(/setItem\s*\([^)\n]*(?:lat=|lon=|postcode)/i);
  });
});
