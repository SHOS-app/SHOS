import { describe, it, expect } from "vitest";
import {
  formatAddress, hasAddress, buildMapsQuery, buildMapsSearchUrl,
  groupLocationsByType, needsAddressNudge, filterLocationsForDirectory, canonicalLocationType, MAPS_SEARCH_BASE,
} from "./locationDirectory.js";

describe("location directory", () => {
  it("formats and detects an address honestly", () => {
    expect(formatAddress({ address: "56 Dean Street", postcode: "W1D 6SQ" })).toBe("56 Dean Street, W1D 6SQ");
    expect(formatAddress({ address: "", postcode: "HU1 1AA" })).toBe("HU1 1AA");
    expect(hasAddress({ name: "Sauna" })).toBe(false);
  });

  it("builds a single-owner Maps URL from name + address + postcode", () => {
    const loc = { name: "Steamworks", address: "Shoreditch", postcode: "EC2A" };
    expect(buildMapsQuery(loc)).toBe("Steamworks, Shoreditch, EC2A");
    expect(buildMapsSearchUrl(loc)).toBe(MAPS_SEARCH_BASE + encodeURIComponent("Steamworks, Shoreditch, EC2A"));
    expect(buildMapsQuery({ name: "Sauna" })).toBe("Sauna"); // a name alone is a valid Maps search
    expect(buildMapsSearchUrl({})).toBe(null); // truly nothing to navigate to
  });

  it("groups by type then name, untyped last, excluding archived/unnamed", () => {
    const groups = groupLocationsByType([
      { name: "B", type: "🛀 Sauna" }, { name: "A", type: "🛀 Sauna" },
      { name: "Clinic", type: "🏥 Clinic" }, { name: "NoType" },
      { name: "", type: "x" }, { name: "Archived", isArchived: true },
    ]);
    expect(groups.map((g) => g.label)).toEqual(["Clinic", "Sauna", "Untyped"]);
    expect(groups[1].locations.map((l) => l.name)).toEqual(["A", "B"]);
  });

  it("canonicalises legacy emoji-tagged types so no duplicate option or group appears", () => {
    expect(canonicalLocationType("🚗 His Car")).toBe("His Car");
    expect(canonicalLocationType("His Car")).toBe("His Car");
    expect(canonicalLocationType("")).toBe("");
    const groups = groupLocationsByType([
      { name: "Legacy car", type: "🚗 His Car" },
      { name: "Plain car", type: "His Car" },
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].locations.map((l) => l.name)).toEqual(["Legacy car", "Plain car"]);
    expect(filterLocationsForDirectory(groups[0].locations, { type: "His Car" })).toHaveLength(2);
    expect(filterLocationsForDirectory([{ name: "A" }, { name: "B", type: "Sauna" }], { type: "__untyped__" }).map((l) => l.name)).toEqual(["A"]);
  });

  it("flags missing addresses by usage with an always-needed type override", () => {
    expect(needsAddressNudge({ name: "His Car", type: "🚗 His Car" }, { usedByCount: 0 })).toBe(false);
    expect(needsAddressNudge({ name: "His Car", type: "🚗 His Car" }, { usedByCount: 2 })).toBe(true);
    expect(needsAddressNudge({ name: "Clinic", type: "🏥 Clinic" }, { usedByCount: 0 })).toBe(true);
    expect(needsAddressNudge({ name: "C", address: "x" }, { usedByCount: 3 })).toBe(false);
    expect(needsAddressNudge({ name: "" })).toBe(false);
  });

  it("filters by type chip and query, excluding archived and unnamed", () => {
    const rows = [
      { name: "Steamworks", type: "🛀 Sauna", address: "Shoreditch" },
      { name: "His flat", type: "🏠 His House", postcode: "HU1 1AA", notes: "quiet" },
      { name: "Archived", type: "🛀 Sauna", isArchived: true },
      { name: "", type: "🛀 Sauna" },
    ];
    expect(filterLocationsForDirectory(rows)).toHaveLength(2);
    expect(filterLocationsForDirectory(rows, { type: "🛀 Sauna" }).map((l) => l.name)).toEqual(["Steamworks"]);
    expect(filterLocationsForDirectory(rows, { query: "hu1" }).map((l) => l.name)).toEqual(["His flat"]);
    expect(filterLocationsForDirectory(rows, { query: "quiet", type: "🏠 His House" })).toHaveLength(1);
    expect(filterLocationsForDirectory(rows, { query: "nomatch" })).toEqual([]);
  });
});
