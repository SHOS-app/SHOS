import { describe, it, expect } from "vitest";
import { imageScale, MAX_IMAGE_EDGE } from "./imageCompression.js";

describe("image compression scale", () => {
  it("never enlarges a small image", () => {
    expect(imageScale(400, 300)).toBe(1);
    expect(imageScale(0, 0)).toBe(1);
    expect(imageScale(NaN, 300)).toBe(1);
  });

  it("caps the longest edge and keeps aspect ratio", () => {
    expect(imageScale(3200, 1600)).toBe(0.5);
    expect(imageScale(1600, 3200)).toBe(0.5);
    expect(imageScale(4000, 3000)).toBeCloseTo(MAX_IMAGE_EDGE / 4000);
  });
});
