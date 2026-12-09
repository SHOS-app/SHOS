// One owner for the decision "may the web build make an update-check request?"
//
// WHY THIS EXISTS. The native path already honours the user's
// Settings -> Data & network toggle (updateCheckService.js). The web build
// had two unconditional fetches — version.json on our own Pages host and the
// GitHub releases API — so turning the toggle off still sent the user's IP to
// a third party. The privacy policy promises the toggle can be turned off;
// published words must match shipped behaviour.
//
// Pure on purpose: it takes the already-read preference and the two facts App
// knows, so a test can exercise the real decision without mounting React.

export function shouldCheckUpdatesWeb(prefs, { isNative = false, isDev = false } = {}) {
  if (isNative || isDev) return false;
  // Defensive default: an older backup without this field must keep the
  // historical behaviour (checks on). Only an explicit false turns it off.
  return prefs?.updateCheckEnabled !== false;
}
