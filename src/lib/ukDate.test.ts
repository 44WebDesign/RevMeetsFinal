import { describe, it, expect } from "vitest";
import { isoToUk, ukToIso } from "./ukDate";

describe("isoToUk", () => {
  it("formats an ISO date as dd/mm/yyyy", () => {
    expect(isoToUk("2027-07-04")).toBe("04/07/2027");
    expect(isoToUk("2026-12-25")).toBe("25/12/2026");
  });
  it("handles ISO datetimes by using the date part", () => {
    expect(isoToUk("2027-01-09T18:30")).toBe("09/01/2027");
  });
  it("returns empty string for empty or malformed input", () => {
    expect(isoToUk("")).toBe("");
    expect(isoToUk("nonsense")).toBe("");
  });
});

describe("ukToIso", () => {
  it("parses a valid UK date to ISO", () => {
    expect(ukToIso("04/07/2027")).toBe("2027-07-04");
    expect(ukToIso("25/12/2026")).toBe("2026-12-25");
  });
  it("accepts single-digit day/month and zero-pads", () => {
    expect(ukToIso("4/7/2027")).toBe("2027-07-04");
  });
  it("rejects impossible calendar dates", () => {
    expect(ukToIso("31/02/2026")).toBeNull();
    expect(ukToIso("32/01/2026")).toBeNull();
    expect(ukToIso("01/13/2026")).toBeNull();
  });
  it("rejects wrong formats (incl. US order and partials)", () => {
    expect(ukToIso("2026-12-25")).toBeNull();
    expect(ukToIso("12/25")).toBeNull();
    expect(ukToIso("")).toBeNull();
  });
  it("round-trips with isoToUk", () => {
    const iso = "2027-03-09";
    expect(ukToIso(isoToUk(iso))).toBe(iso);
  });
});
