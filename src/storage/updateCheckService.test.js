import { describe, it, expect, vi, beforeEach } from "vitest";

let releaseBody = "";

vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock("../repositories/appPreferencesRepository.js", () => ({
  AppPreferencesRepository: { getPreferences: async () => ({ updateCheckEnabled: true }) },
}));

vi.stubGlobal("__BUILD_SHA__", "aaaaaaa");
vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ body: releaseBody }) })));

const { checkForUpdate } = await import("./updateCheckService.js");

beforeEach(() => { fetch.mockClear(); releaseBody = ""; });

describe("native update check", () => {
  it("matches the current release-body wording", async () => {
    releaseBody = "Privately signed alpha build from commit aaaaaaa1111222233334444.";
    expect(await checkForUpdate()).toEqual({ updateAvailable: false, latestSha: "aaaaaaa" });
  });

  it("also matches the older wording so an old release is not misread", async () => {
    releaseBody = "Automated debug build from commit aaaaaaa1111222233334444.";
    expect(await checkForUpdate()).toEqual({ updateAvailable: false, latestSha: "aaaaaaa" });
  });

  it("reports a genuinely newer commit", async () => {
    releaseBody = "Privately signed alpha build from commit bbbbbbb1111222233334444.";
    expect(await checkForUpdate()).toEqual({ updateAvailable: true, latestSha: "bbbbbbb" });
  });
});
