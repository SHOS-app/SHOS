// One owner for "the offset a time was recorded under".
//
// JS's getTimezoneOffset() is MINUTES BEHIND UTC (BST = -60, EST = +300).
// Humans think in +HH:MM / -HH:MM the other way round. Keeping the conversion
// in one pure module means the dose-log editor, the encounter form and the
// FHIR importer cannot each invent a different sign convention.
//
// `null` means AUTO: use the device clock. That is the default everywhere.

export function parseOffsetInput(text) {
  const match = /^([+-])(\d{1,2}):([0-5]\d)$/.exec(String(text || "").trim());
  if (!match) return null;
  const hours = Number(match[2]);
  const minutes = Number(match[3]);
  if (hours > 14 || (hours === 14 && minutes !== 0)) return null;
  const magnitude = hours * 60 + minutes;
  const result = match[1] === "+" ? -magnitude : magnitude;
  // Avoid -0: it is a different value under Object.is and would make a
  // round-trip test fail for UTC even though the maths is identical.
  return result === 0 ? 0 : result;
}

export function formatOffsetInput(minutes) {
  if (typeof minutes !== "number" || !Number.isFinite(minutes)) return "";
  const sign = minutes <= 0 ? "+" : "-";
  const magnitude = Math.abs(minutes);
  const hours = String(Math.floor(magnitude / 60)).padStart(2, "0");
  const mins = String(magnitude % 60).padStart(2, "0");
  return `${sign}${hours}:${mins}`;
}
