import fs from "fs";
import path from "path";
import { describe, it, expect } from "vitest";
import { APP_CHANGELOG } from "./changelog";
import packageJson from "../../package.json";

const read = (p) => fs.readFileSync(path.resolve(process.cwd(), p), "utf8");

describe("in-app and web changelog stay in step", () => {
  it("public/changelog.json mirrors the in-app What's new list", () => {
    const web = JSON.parse(read("public/changelog.json"));
    expect(web.date).toBe(APP_CHANGELOG.date);
    expect(web.items).toEqual(APP_CHANGELOG.items);
    expect(APP_CHANGELOG.version).toBe(packageJson.version);
  });

  it("AboutScreen shows a plain-English What's new section beside the version", () => {
    const src = read("src/modules/settings/AboutScreen.jsx");
    expect(src).toContain("APP_CHANGELOG");
    expect(src).toContain("What&apos;s new in {APP_CHANGELOG.version}");
    expect(src).toContain("about.version");
  });
});
