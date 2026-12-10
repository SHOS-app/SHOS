// Seed/demo dates, in the app's fake-UTC wall-clock convention.
//
// The old seed helpers used UTC dates but local `setHours()` and then
// `.toISOString()`, so a device whose local day differed from its UTC day
// produced dates one day off from `todayAsStoredDate()`. The frozen seed
// snapshot then saw untouched demo records as "real" and Clear Sample Data
// silently kept a demo medication. One owner for the conversion fixes both.

export function daysAgoAsStored(n, hour = 9, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const pad = (v) => String(v).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hour)}:${pad(minute)}:00.000Z`;
}

export function daysAgoAsStoredDate(n) {
  return daysAgoAsStored(n).slice(0, 10);
}
