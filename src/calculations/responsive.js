import { useState, useEffect } from "react";

// Real width-aware responsive primitive (#93, 15-16 Sep 2026) — the
// one place this app hooks a desktop-only UI branch into. A live,
// resize-aware width check, not a guessed pixel threshold. Originally
// built inside SHOS_Home_Prototype.jsx for the "Home shortcuts on desktop"
// round, promoted here once a second file (Settings' Guide/Glossary
// screens) needed the same check, per that item's own #93 design doc.
//
// 29 Dec — owner chose "contained wide-screen polish": threshold lowered
// from 900 to 820 so an 820x1180 portrait tablet (and 1024x768 landscape)
// reuses the existing desktop multi-column grid branches rather than
// stretching a phone-width single column. Every phone width (<= 820px)
// stays on the byte-for-byte identical mobile render path.
//
// Every consumer's own contract, non-negotiable given two prior
// zoom/transform-scale regressions that broke mobile: this hook only
// ever gates an ADDITIVE desktop-only branch. The mobile (< 820px)
// render path must stay byte-for-byte identical to what it was before
// a consumer started using this hook — never restyle the existing
// branch "for both," always add a new one.
export const DESKTOP_WIDTH_THRESHOLD = 820;
export function useIsDesktopWidth() {
  const [isDesktop, setIsDesktop] = useState(() => typeof window !== "undefined" && window.innerWidth >= DESKTOP_WIDTH_THRESHOLD);
  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= DESKTOP_WIDTH_THRESHOLD);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return isDesktop;
}
