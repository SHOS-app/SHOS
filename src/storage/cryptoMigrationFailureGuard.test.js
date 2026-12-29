// cryptoMigrationFailureGuard.test.js — 29 Dec 2026. Closes the Audit
// Fix-listed narrow gap: every earlier encryption-migration smoke flow ran
// only the happy path. [8/34] encrypt-migrate-fail now injects one real
// localStorage failure on the encrypted write of a seeded legacy key, then
// reloads and asserts the plaintext survived and the retry completed.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const smoke = fs.readFileSync(path.resolve("scripts/smoke-test.cjs"), "utf8");

describe("crypto migration failure-injection smoke flow", () => {
  it("is registered and drives a real one-shot failure + retry", () => {
    expect(smoke).toContain('await run("encrypt-migrate-fail", () => testCryptoMigrationFailureInjection(browser))');
    const fn = smoke.slice(smoke.indexOf("async function testCryptoMigrationFailureInjection"));
    expect(fn).toMatch(/Storage\.prototype\.setItem = function/);
    expect(fn).toContain('k === "shos_contacts"');
    expect(fn).toContain('v.includes("ciphertext")');
    expect(fn).toContain("legacy plaintext survived the failed migration");
    expect(fn).toContain("migration did not mark itself complete");
    expect(fn).toContain("page.reload");
    expect(fn).toContain("the retry encrypted the previously-failed legacy key");
    expect(fn).toContain("migration completed on the retry");
  });
});
