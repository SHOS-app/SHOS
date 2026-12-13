// focusAppearanceGuard.test.js — 13 Dec 2026, WCAG 2.2 cheap wins.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (p) => readFileSync(path.join(process.cwd(), p), "utf8");
const html = read("index.html");
const app = read("src/App.jsx");
const search = read("src/modules/SHOS_GlobalSearch_Prototype.jsx");

describe("focus visibility and appearance", () => {
  it("has one global :focus-visible indicator", () => {
    expect(html).toMatch(/:focus-visible\s*\{[^}]*outline:\s*2px solid/);
  });

  it("the search input no longer removes the indicator", () => {
    expect(search).not.toMatch(/outline:\s*"none"/);
  });

  it("the scroller reserves room for sticky bars when focus moves", () => {
    expect(app).toMatch(/<main style=\{[\s\S]{0,400}scrollPaddingTop:/);
  });

  it("password fields declare purpose to password managers", () => {
    expect(app).toMatch(/autoComplete="current-password"/);
    expect(app).toMatch(/autoComplete="new-password"/);
  });
});
