import { describe, it, expect } from "vitest";
import { CONSERVATIVE_QUOTA_BYTES, getStorageHeadroom, storageHeadroomMessage } from "./storageHeadroom";

describe("storage headroom warning thresholds", () => {
  it("stays ok below 75% of the conservative 5 MB budget", () => {
    expect(getStorageHeadroom(0).level).toBe("ok");
    expect(getStorageHeadroom(CONSERVATIVE_QUOTA_BYTES * 0.74).level).toBe("ok");
    expect(storageHeadroomMessage("ok")).toBe("");
  });
  it("warns at 75% and escalates at 90%", () => {
    expect(getStorageHeadroom(CONSERVATIVE_QUOTA_BYTES * 0.75).level).toBe("warn");
    expect(getStorageHeadroom(CONSERVATIVE_QUOTA_BYTES * 0.89).level).toBe("warn");
    expect(getStorageHeadroom(CONSERVATIVE_QUOTA_BYTES * 0.9).level).toBe("critical");
    expect(storageHeadroomMessage("warn")).toMatch(/Export a backup/);
    expect(storageHeadroomMessage("critical")).toMatch(/may not save/);
  });
});
