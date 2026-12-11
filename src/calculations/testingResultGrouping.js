// testingResultGrouping.js — 11 Dec 2026, owner ask.
// A positive result at two sites on the same day (oral + anal, same
// organism) should read as ONE entry — "Positive — oral, anal" — with the
// individual records available on tap. This is a DISPLAY grouping only:
// nothing is merged, deleted or rewritten in TestingRepository, and every
// original row stays reachable and independently editable.
//
// Grouping is deliberately narrow: only non-pending POSITIVE tests, only
// the same calendar day, only the same organism set. `sorted` is newest
// first, so same-day tests are adjacent and this is a contiguous grouping.

const dayKey = (test) => String(test.date || "").slice(0, 10); // fake-UTC stored convention

function isPositive(test, resultNameById) {
  const pending = test.resultDate && new Date(test.resultDate) > new Date();
  if (pending) return false;
  return (test.resultIds || [])
    .map((id) => resultNameById.get(id))
    .filter(Boolean)
    .some((name) => name.toLowerCase() === "positive");
}

function organismKey(test) {
  const ids = test.organismIds?.length ? test.organismIds : (test.testingFor || []);
  return ids.slice().sort().join("|");
}

export function positiveGroupKey(test, resultNameById) {
  if (!isPositive(test, resultNameById)) return null;
  return `positive|${dayKey(test)}|${organismKey(test)}`;
}

export function groupPositiveTests(tests, resultNameById) {
  const entries = [];
  for (const test of tests) {
    const key = positiveGroupKey(test, resultNameById);
    const last = entries[entries.length - 1];
    if (key && last && last.key === key) {
      last.tests.push(test);
      last.single = false; // two or more records now share this row
    } else {
      // A single positive still renders as a normal TestRow — there is
      // nothing to expand until a second site joins it.
      entries.push(key ? { key, tests: [test], single: true } : { key: test.id, tests: [test], single: true });
    }
  }
  return entries;
}

export function groupSites(tests) {
  const seen = new Set();
  const sites = [];
  for (const test of tests) {
    for (const site of test.sampleType || []) {
      if (!seen.has(site)) { seen.add(site); sites.push(site); }
    }
  }
  return sites;
}
