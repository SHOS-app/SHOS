// encounterLoads.js — 14 Dec 2026, owner feedback.
// A selected site for me and a selected site for my partner means at least
// two loads. This is a MINIMUM, not a count: one site can be reached by more
// than one load, and "Didn't happen" is not a site. Never auto-override an
// explicit number the user entered.
const REAL_SITE = (site) => Boolean(site) && site !== "Didn't happen";

export function minimumLoads(whereICame = [], whereHeCame = []) {
  const count = (list) => (Array.isArray(list) ? list.filter(REAL_SITE).length : 0);
  return count(whereICame) + count(whereHeCame);
}
