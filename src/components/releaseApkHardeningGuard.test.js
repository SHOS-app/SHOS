// releaseApkHardeningGuard.test.js — 29 Dec 2026. Verified against the
// published SHOS-secure-94bd3c5 APK with aapt: targetSdk 36, release-signed,
// no android:debuggable in the manifest, and no WebView remote-debugging
// call in any Java source. Keeps the "debug APK would allow chrome://inspect
// JS injection" question pinned in CI.
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (p) => fs.readFileSync(path.resolve(p), "utf8");

function javaFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(path.resolve(dir), { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...javaFiles(full));
    else if (entry.name.endsWith(".java")) out.push(full);
  }
  return out;
}

describe("published APK hardening", () => {
  it("release build has no android:debuggable and no WebView remote debugging", () => {
    expect(read(".github/workflows/build-apk.yml")).toMatch(/\.\/gradlew assembleRelease/);
    const manifest = read("android/app/src/main/AndroidManifest.xml");
    expect(manifest).not.toMatch(/android:debuggable/);
    for (const file of javaFiles("android/app/src/main/java/com/shos/app")) {
      expect(read(file), file).not.toContain("setWebContentsDebuggingEnabled");
    }
  });
});
