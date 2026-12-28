// reportEndpoint.js — 28 Dec 2026. One pure seam for the user-configured
// error-report destination, so the HTTPS refusal can be tested behaviourally
// instead of only by grepping the JSX. Nothing here sends anything: the report
// is always saved locally first, so refusing an unsafe URL loses no data.
export function resolveReportEndpoint(raw) {
  try {
    const url = new URL(String(raw || "").trim());
    return url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}
