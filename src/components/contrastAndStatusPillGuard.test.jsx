import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { contrastRatio, whiteTextContrast, darkenForWhiteText } from "../calculations/designTokens";
import StatusPill from "./StatusPill";

const T = {
  actionGreenText: "#5FD9A4", actionGreen: "#009E73", goldText: "#FFD666",
  actionRed: "#FF7A7E", textSecondary: "#6B7280", surface: "#FFFFFF", border: "#D1D5DB",
};

describe("contrast-safe custom colours", () => {
  it("uses the real WCAG ratio", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
    expect(whiteTextContrast("#E8D400")).toBeLessThan(4.5);
  });

  it("darkens a pale colour until white text clears AA", () => {
    const safe = darkenForWhiteText("#E8D400");
    expect(safe).toMatch(/^#[0-9A-F]{6}$/);
    expect(whiteTextContrast(safe)).toBeGreaterThanOrEqual(4.5);
    expect(whiteTextContrast(safe)).toBeGreaterThan(whiteTextContrast("#E8D400"));
  });

  it("leaves an already-safe colour alone", () => {
    expect(darkenForWhiteText("#381579")).toBe("#381579");
  });

  it("warns in Colour scheme and only changes on an explicit tap", () => {
    const src = readFileSync(path.join(process.cwd(), "src", "modules", "settings", "DesignScreen.jsx"), "utf8");
    expect(src).toMatch(/whiteTextContrast\(currentValue\)/);
    expect(src).toMatch(/onSetColor\(colorKey, safe\)/);
  });
});

describe("StatusPill", () => {
  it("shows the state as a visible word, not an emoji", () => {
    render(<StatusPill T={T} tone="bad" label="Positive" />);
    expect(screen.getByText("Positive")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });

  it("is silent to screen readers until it is a live value", () => {
    const { rerender } = render(<StatusPill T={T} tone="neutral" label="Older entry" />);
    expect(screen.queryByRole("status")).toBeNull();
    rerender(<StatusPill T={T} tone="warn" label="Pending" live />);
    expect(screen.getByRole("status").textContent).toContain("Pending");
  });
});
