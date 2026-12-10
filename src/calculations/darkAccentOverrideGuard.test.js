// darkAccentOverrideGuard.test.js — 10 Dec 2026.
// resolveDarkAccent() is meant to keep each module's approved dark-mode
// companion until the user ACTUALLY customises that key, then derive a
// dark counterpart from the user's own colour. The `overrides` map it
// checks was never populated, so the second half never ran: with the
// CVD-safe preset on, dark-mode Medication/Healthcare/Encounters kept
// their default colours. These tests pin both halves of that contract.
import { describe, it, expect, afterEach } from "vitest";
import {
  ACCENTS, ACTION, applyRealAccentOverrides,
  resolveDarkAccent, deriveDarkAccent,
} from "./designTokens";

describe("dark-mode accent resolution", () => {
  afterEach(() => applyRealAccentOverrides({}));

  it("keeps the hand-picked companion while nothing is customised", () => {
    expect(resolveDarkAccent("medication", "#123456", "#5B85F5")).toBe("#5B85F5");
    expect(resolveDarkAccent("healthcare", "#123456", "#0E8144")).toBe("#0E8144");
  });

  it("switches to a derived version of the user's colour once overridden", () => {
    applyRealAccentOverrides({ medication: "#0072B2" });
    expect(ACCENTS.medication).toBe("#0072B2");
    expect(resolveDarkAccent("medication", ACCENTS.medication, "#5B85F5"))
      .toBe(deriveDarkAccent("#0072B2"));
    // It must be the derived value, not the fallback companion.
    expect(resolveDarkAccent("medication", ACCENTS.medication, "#5B85F5"))
      .not.toBe("#5B85F5");
  });

  it("applies the same rule to the semantic red/green pair", () => {
    applyRealAccentOverrides({ actionRed: "#AD4D00", actionGreen: "#009E73" });
    expect(ACTION.red).toBe("#AD4D00");
    expect(resolveDarkAccent("actionRed", ACTION.red, "#FF7A7E"))
      .toBe(deriveDarkAccent("#AD4D00"));
    expect(resolveDarkAccent("actionGreen", ACTION.green, "#5FD9A4"))
      .toBe(deriveDarkAccent("#009E73"));
  });

  it("clears back to the approved companions when overrides are removed", () => {
    applyRealAccentOverrides({ medication: "#0072B2" });
    applyRealAccentOverrides({});
    expect(resolveDarkAccent("medication", ACCENTS.medication, "#5B85F5"))
      .toBe("#5B85F5");
  });
});
