// statsTrends.js — 27 Dec 2026 deterministic trends (no API/AI).
// Pure helpers over the app's own records, using the stored-frame day-key
// arithmetic established in statsCalculations.getAdherenceTrend so a trend
// cannot shift with the device timezone or DST.

function dayKey(d) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function monthBuckets(monthsBack, now) {
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return Array.from({ length: monthsBack }, (_, i) => {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (monthsBack - 1 - i), 1));
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0));
    const endKey = dayKey(end);
    return {
      label: start.toLocaleDateString(undefined, { month: "short", year: "2-digit", timeZone: "UTC" }),
      startKey: dayKey(start),
      rangeEndKey: endKey < todayKey ? endKey : todayKey,
    };
  });
}

function dayDiff(startKey, endKey) {
  return Math.round(Date.parse(`${endKey}T00:00:00Z`) / 86400000) -
    Math.round(Date.parse(`${startKey}T00:00:00Z`) / 86400000) + 1;
}

/** Average encounter enjoyment rating per primary contact, with dated points. */
export function getRatingTrendByContact(encounters = [], contacts = [], {
  monthsBack = 6, now = new Date(), topN = 5, resolveContactName = null,
} = {}) {
  const byContact = new Map();
  (encounters || []).filter((e) => !e.isArchived && e.enjoymentRating !== "" && e.enjoymentRating != null)
    .forEach((e) => {
      const rating = Number(e.enjoymentRating);
      const id = (e.attendeeIds || [])[0] || null;
      if (!Number.isFinite(rating) || !id) return;
      const row = byContact.get(id) || { id, total: 0, count: 0, byDate: [] };
      row.total += rating;
      row.count += 1;
      row.byDate.push({ date: typeof e.date === "string" ? e.date.slice(0, 10) : "", rating });
      byContact.set(id, row);
    });
  const resolve = resolveContactName || ((id) => {
    const c = (contacts || []).find((x) => x.id === id);
    return c ? (c.nickname || c.name) : "Unknown contact";
  });
  return [...byContact.values()]
    .sort((a, b) => b.count - a.count || (b.total / b.count) - (a.total / a.count))
    .slice(0, topN)
    .map((r) => ({
      id: r.id,
      name: resolve(r.id),
      avg: Math.round(r.total / r.count),
      count: r.count,
      byDate: r.byDate.sort((a, b) => a.date.localeCompare(b.date)),
    }));
}

/** Monthly count of scheduled days with no logged dose, for once-daily meds. */
export function getMissedDoseTrend(medications = [], { monthsBack = 6, now = new Date() } = {}) {
  const daily = (medications || []).filter((m) =>
    !m.isArchived && m.usagePattern === "daily" && (m.dosesPerDay || 1) === 1
  );
  return monthBuckets(monthsBack, now).map((b) => {
    let missed = 0;
    daily.forEach((m) => {
      const startDate = typeof m.startDate === "string" ? m.startDate.slice(0, 10) : "";
      const effectiveStart = startDate && startDate > b.startKey ? startDate : b.startKey;
      if (effectiveStart > b.rangeEndKey) return;
      const days = dayDiff(effectiveStart, b.rangeEndKey);
      if (days <= 0) return;
      const doseDays = new Set((m.logs || [])
        .filter((l) => l.type === "dose" && !l.voided)
        .map((l) => (typeof l.date === "string" ? l.date.slice(0, 10) : ""))
        .filter(Boolean));
      let hit = 0;
      for (let d = 0; d < days; d++) {
        const key = dayKey(new Date(Date.parse(`${effectiveStart}T00:00:00Z`) + d * 86400000));
        if (doseDays.has(key)) hit++;
      }
      missed += Math.max(0, days - hit);
    });
    return { label: b.label, missed };
  });
}

/** Monthly usage counts for the most-used locations across encounters + visits. */
export function getLocationTrend(encounters = [], visits = [], resolveLocationName = null, {
  monthsBack = 6, now = new Date(), topN = 5,
} = {}) {
  const buckets = monthBuckets(monthsBack, now);
  const byId = new Map();
  const add = (id, date) => {
    if (!id || typeof date !== "string" || !date.slice(0, 10)) return;
    const key = date.slice(0, 10);
    const bucket = buckets.find((b) => key >= b.startKey && key <= b.rangeEndKey);
    if (!bucket) return;
    const row = byId.get(id) || { id, total: 0, byMonth: buckets.map((b) => ({ label: b.label, count: 0 })) };
    row.total += 1;
    row.byMonth[buckets.indexOf(bucket)].count += 1;
    byId.set(id, row);
  };
  (encounters || []).filter((e) => !e.isArchived).forEach((e) => add(e.locationId, e.date));
  (visits || []).filter((v) => !v.isArchived).forEach((v) => add(v.locationId, v.date));
  const resolve = resolveLocationName || ((id) => id);
  return [...byId.values()]
    .sort((a, b) => b.total - a.total)
    .slice(0, topN)
    .map((r) => ({ id: r.id, name: resolve(r.id), total: r.total, byMonth: r.byMonth }));
}
