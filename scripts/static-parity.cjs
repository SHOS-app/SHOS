// static-parity.cjs — 27 Dec 2026 CPU-only cross-module design parity audit.
// Complements visual-parity.cjs (which measures the live DOM) with source-level
// comparisons across identical features and a tone/comfort sweep.
// Demo-only source strings; outputs private report to SHOS-artifacts/beta-sim/.
const fs = require("fs");
const path = require("path");

const SRC = path.resolve(__dirname, "..", "src");
const OUT = path.resolve(__dirname, "..", "..", "SHOS-artifacts", "beta-sim");
const modulesDir = path.join(SRC, "modules");
const files = fs.readdirSync(modulesDir).filter((f) => /\.(jsx|js)$/.test(f) && !/\.test\./.test(f));
const read = (p) => fs.readFileSync(p, "utf8");

const findings = [];

// 1. Header shortcut icons: compare size/padding/aria across modules.
const shortcutRows = [];
for (const f of files) {
  const src = read(path.join(modulesDir, f));
  const hits = [...src.matchAll(/<(SettingsIcon|GearIcon|XIcon|QuickExitButton|Search)[^>]{0,400}/g)];
  for (const m of hits) {
    const snippet = m[0].replace(/\s+/g, " ");
    const size = /size=\{(\d+)\}/.exec(snippet)?.[1];
    const padding = /padding:\s*(\d+)/.exec(snippet)?.[1];
    const aria = /aria-label=\{?["']([^"']+)["']/.exec(snippet)?.[1];
    if (size || padding) shortcutRows.push({ file: f, tag: m[1], size: size || "", padding: padding || "", aria: aria || "" });
  }
}
const sizes = [...new Set(shortcutRows.filter((r) => r.size).map((r) => r.size))];
const paddings = [...new Set(shortcutRows.filter((r) => r.padding).map((r) => r.padding))];
if (sizes.length > 1) findings.push(`Header/title icon size props vary: ${sizes.join(", ")}px`);
if (paddings.length > 1) findings.push(`Header/title icon padding varies: ${paddings.join(", ")}px`);

// 2. Button style helpers — compare local definitions of identical utilities.
const styleHelpers = [];
for (const f of files) {
  const src = read(path.join(modulesDir, f));
  for (const name of ["btnStyle", "SectionCard", "ReadRow", "TextField", "SelectField", "DateTimeField", "buildLight", "buildDark"]) {
    const re = new RegExp(`(?:function|const)\\s+${name}\\b`);
    if (re.test(src)) styleHelpers.push({ file: f, helper: name });
  }
}
for (const name of ["btnStyle", "SectionCard", "ReadRow", "TextField", "SelectField", "DateTimeField"]) {
  const where = styleHelpers.filter((h) => h.helper === name).map((h) => h.file);
  if (where.length >= 3) findings.push(`${name} defined locally in ${where.length} modules: ${where.join(", ")}`);
}

// 3. Tone / comfort sweep on user-facing locale strings.
const en = JSON.parse(read(path.join(SRC, "i18n", "en.json")));
function walk(obj, prefix = "", out = []) {
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out.push({ key, value: v });
    else if (v && typeof v === "object") walk(v, key, out);
  }
  return out;
}
const strings = walk(en);
const emoji = strings.filter((s) => /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s.value));
const legacyWords = strings.filter((s) => /\blegacy\b|not used|deprecated/i.test(s.value));
const clinicalWords = strings.filter((s) => /\b(non-?compliant|failed|diagnos|prescrib|urgent|abnormal)\b/i.test(s.value));
if (emoji.length) findings.push(`User-facing strings with emoji (${emoji.length}): ${emoji.slice(0, 8).map((s) => `${s.key}="${s.value}"`).join(" · ")}`);
if (legacyWords.length) findings.push(`User-facing "legacy/dead" wording (${legacyWords.length}): ${legacyWords.map((s) => `${s.key}="${s.value}"`).join(" · ")}`);
if (clinicalWords.length) findings.push(`Clinical/directive wording to review (${clinicalWords.length}): ${clinicalWords.slice(0, 10).map((s) => s.key).join(", ")}`);

// 4. Fixed line-height < 1.3 in JSX source (WCAG 1.4.12 comfort proxy).
const tightLineHeight = [];
for (const f of files) {
  const src = read(path.join(modulesDir, f));
  const re = /lineHeight:\s*(1(?:\.[0-2])?)(?:\s*,|\s*\})/g;
  const hits = [...src.matchAll(re)].map((m) => m[1]);
  if (hits.length) tightLineHeight.push(`${f}: ${hits.length} site(s) (${[...new Set(hits)].join(", ")})`);
}
if (tightLineHeight.length) findings.push(`Fixed tight line-heights: ${tightLineHeight.join(" · ")}`);

// 5. Infrequent / secondary screens inventory: which have a smoke or beta check?
const smoke = read(path.join(__dirname, "smoke-test.cjs"));
const beta = read(path.join(__dirname, "beta-sim.cjs"));
const secondary = [
  "SafetyShareSheet", "PartnerNotification", "Timeline", "ClinicCard",
  "ShareScreen", "AboutScreen", "ResourcesScreen", "GuideScreen", "GlossaryScreen",
  "CalendarScreen", "TrashScreen", "DeveloperToolsScreen", "ErrorLogScreen",
  "NotificationHistory", "AutomaticBackupsScreen", "DataNetworkScreen",
  "WidgetsScreen", "PreferencesScreen", "NotificationsScreen", "ClinicalEvidence",
];
const coverage = secondary.map((s) => ({
  screen: s,
  inSmoke: smoke.includes(s.replace("Screen", "")) || smoke.includes(s),
  inBeta: beta.includes(s.replace("Screen", "")) || beta.includes(s),
}));

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "static-parity-report.json"), JSON.stringify({ findings, shortcutRows, styleHelpers, emoji, legacyWords, clinicalWords, coverage }, null, 2));
const md = [
  "# Static design parity & tone report (source only, demo data)",
  "",
  "## Findings",
  ...(findings.length ? findings.map((f) => `- ${f}`) : ["- None"]),
  "",
  "## Secondary screen coverage",
  ...coverage.map((c) => `- ${c.screen}: smoke=${c.inSmoke} beta=${c.inBeta}`),
];
fs.writeFileSync(path.join(OUT, "static-parity-report.md"), md.join("\n"));
console.log(`STATIC PARITY: ${findings.length} findings, ${coverage.filter((c) => !c.inSmoke && !c.inBeta).length} secondary screens with no named smoke/beta check`);
for (const f of findings) console.log("  - " + f.slice(0, 260));
console.log(`Report: ${path.join(OUT, "static-parity-report.md")}`);
