// cspGuard.test.js — 28 Dec 2026. The CSP lives in a <meta> tag because the
// web/PWA Deploy is GitHub Pages (no HTTP headers). Guard the two things that
// actually matter: no ignored directives that spam the console and give false
// confidence, and no plaintext/wildcard outbound fetch permissions.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const html = fs.readFileSync(path.resolve("index.html"), "utf8");
const meta = /<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1];

describe("meta CSP", () => {
  it("exists and contains no directives ignored in a <meta> tag", () => {
    expect(meta, "CSP meta tag missing").toBeTruthy();
    expect(meta).not.toMatch(/frame-ancestors|report-uri/i);
  });

  it("locks scripts and only allows HTTPS outbound fetches", () => {
    expect(meta).toMatch(/script-src 'self'/);
    expect(meta).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
    expect(meta).toMatch(/connect-src 'self' https:/);
    expect(meta).not.toMatch(/connect-src[^;]*http:\/\//);
    expect(meta).not.toMatch(/connect-src[^;]*\*/);
  });
});
