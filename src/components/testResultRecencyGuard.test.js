import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const source = readFileSync("src/modules/SHOS_Testing_Prototype.jsx", "utf8");
const translations = JSON.parse(readFileSync("src/i18n/en.json", "utf8"));
const stripComments = (src) => src
  .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "))
  .replace(/\/\/.*$/gm, (comment) => comment.replace(/[^\n]/g, " "));
const code = stripComments(source);
const rowStart = code.indexOf("function TestRow(");
const rowEnd = code.indexOf("export default function TestingModule", rowStart);
const testRow = rowStart >= 0 && rowEnd > rowStart ? code.slice(rowStart, rowEnd) : "";

describe("older Testing results remain explicit", () => {
  it("marks an old row explicitly rather than relying on faded text alone", () => {
    expect(testRow).toMatch(/isOlder\s*&&\s*<span[^>]*>\{tr\("testing\.olderTest", "Older test"\)\}<\/span>/);
    expect(translations.testing.olderTest).toBe("Older test");
  });

  it("keeps the result's positive/negative state explicit at full opacity", () => {
    // 11 Dec: the result is now a StatusPill (word + tone), not bare
    // coloured text. The guard's intent — explicit state, no fading —
    // stays the same, so check the tone selection instead of a hex colour.
    const resultBlock = testRow.match(/resultNames\.length > 0\s*\?\s*\([\s\S]*?<StatusPill[\s\S]*?\/>/)?.[0];
    expect(resultBlock, "could not find the visible TestRow result block").toBeTruthy();
    expect(resultBlock).toMatch(/tone=\{isPositive \? "bad" : isNegative \? "good" : "warn"\}/);
    expect(resultBlock).not.toMatch(/opacity\s*:/);
  });

  it("strips explanatory comments but preserves the code being guarded", () => {
    const probe = "const visible = true; // Older test\nconst result = 1;";
    expect(stripComments(probe)).toContain("const visible = true;");
    expect(stripComments(probe)).toContain("const result = 1;");
    expect(stripComments(probe)).not.toContain("Older test");
    expect(testRow).not.toBe("");
  });
});
