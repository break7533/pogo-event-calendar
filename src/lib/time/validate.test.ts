import { describe, expect, it } from "vitest";
import type { TimePoint } from "./types.ts";
import { isValidDailyHours, isValidTimePoint } from "./validate.ts";

describe("isValidTimePoint", () => {
  it("accepts well-formed points of every kind", () => {
    const valid: TimePoint[] = [
      { kind: "local", at: "2026-12-13T14:00" },
      { kind: "zoned", at: "2026-12-10T13:00", zone: "America/Los_Angeles" },
      { kind: "date", on: "2026-12-19" },
      { kind: "month", month: "2027-01" },
      { kind: "unknown" },
    ];
    for (const point of valid) expect(isValidTimePoint(point), JSON.stringify(point)).toBe(true);
  });

  it("rejects bad formats, impossible dates and unknown zones", () => {
    const invalid: TimePoint[] = [
      { kind: "local", at: "2026-12-13T14:00:00" },
      { kind: "local", at: "2026-02-30T10:00" },
      { kind: "zoned", at: "2026-12-10T13:00", zone: "PT" },
      { kind: "zoned", at: "2026-12-10T13:00", zone: "-08:00" },
      { kind: "date", on: "2026-12-32" },
      { kind: "month", month: "2027-1" },
    ];
    for (const point of invalid) expect(isValidTimePoint(point), JSON.stringify(point)).toBe(false);
  });
});

describe("isValidDailyHours", () => {
  it("needs two valid, different times", () => {
    expect(isValidDailyHours({ from: "17:00", to: "21:00" })).toBe(true);
    expect(isValidDailyHours({ from: "21:00", to: "02:00" })).toBe(true);
    expect(isValidDailyHours({ from: "17:00", to: "17:00" })).toBe(false);
    expect(isValidDailyHours({ from: "17:00", to: "24:00" })).toBe(false);
  });
});
