import { describe, expect, it } from "vitest";
import { compareTimePoints, isWindowOrdered, resolvePoint, resolveWindow } from "./resolve.ts";
import type { TimePoint, TimeWindow } from "./types.ts";

const HOUR = 3_600_000;
const iso = (instant: number | null | undefined) => (instant == null ? instant : new Date(instant).toISOString());
const local = (at: string): TimePoint => ({ kind: "local", at });
const pt = (at: string): TimePoint => ({ kind: "zoned", at, zone: "America/Los_Angeles" });
const date = (on: string): TimePoint => ({ kind: "date", on });

describe("resolvePoint", () => {
  it("reads local times in the viewer's zone", () => {
    expect(iso(resolvePoint(local("2026-12-13T14:00"), "Europe/London")?.start)).toBe("2026-12-13T14:00:00.000Z");
    expect(iso(resolvePoint(local("2026-12-13T14:00"), "Asia/Tokyo")?.start)).toBe("2026-12-13T05:00:00.000Z");
    expect(iso(resolvePoint(local("2026-12-13T14:00"), "America/Los_Angeles")?.start)).toBe("2026-12-13T22:00:00.000Z");
  });

  it("reads zoned times in their own zone, whoever is looking", () => {
    for (const viewer of ["Europe/London", "Asia/Tokyo", "Australia/Sydney"]) {
      expect(iso(resolvePoint(pt("2026-12-10T13:00"), viewer)?.start), viewer).toBe("2026-12-10T21:00:00.000Z");
    }
  });

  it("gives exact times a zero-length span", () => {
    const span = resolvePoint(local("2026-12-13T14:00"), "Europe/London");
    expect(span?.end).toBe(span?.start);
  });

  it("covers a whole viewer-local day for a date", () => {
    const london = resolvePoint(date("2026-12-13"), "Europe/London");
    expect([iso(london?.start), iso(london?.end)]).toEqual(["2026-12-13T00:00:00.000Z", "2026-12-14T00:00:00.000Z"]);
    const tokyo = resolvePoint(date("2026-12-13"), "Asia/Tokyo");
    expect([iso(tokyo?.start), iso(tokyo?.end)]).toEqual(["2026-12-12T15:00:00.000Z", "2026-12-13T15:00:00.000Z"]);
  });

  it("makes daylight-saving days 23 and 25 hours long", () => {
    const spring = resolvePoint(date("2026-03-08"), "America/Los_Angeles");
    const fall = resolvePoint(date("2026-11-01"), "America/Los_Angeles");
    expect(spring && spring.end - spring.start).toBe(23 * HOUR);
    expect(fall && fall.end - fall.start).toBe(25 * HOUR);
  });

  it("covers a whole month, including December into January", () => {
    const january = resolvePoint({ kind: "month", month: "2027-01" }, "Europe/London");
    expect([iso(january?.start), iso(january?.end)]).toEqual(["2027-01-01T00:00:00.000Z", "2027-02-01T00:00:00.000Z"]);
    expect(iso(resolvePoint({ kind: "month", month: "2026-12" }, "Etc/UTC")?.end)).toBe("2027-01-01T00:00:00.000Z");
  });

  it("returns null for unknown", () => {
    expect(resolvePoint({ kind: "unknown" }, "Europe/London")).toBeNull();
  });

  it("throws on malformed values instead of guessing", () => {
    expect(() => resolvePoint(local("2026-12-13 14:00"), "Europe/London")).toThrow(RangeError);
    expect(() => resolvePoint({ kind: "zoned", at: "2026-12-13T14:00", zone: "PT" }, "Europe/London")).toThrow(RangeError);
  });
});

describe("resolveWindow", () => {
  it("spans start edge to end edge, so a date end includes that whole day", () => {
    const window: TimeWindow = { start: date("2026-12-07"), end: date("2026-12-13") };
    const { start, end } = resolveWindow(window, "Europe/Lisbon");
    expect([iso(start), iso(end)]).toEqual(["2026-12-07T00:00:00.000Z", "2026-12-14T00:00:00.000Z"]);
  });

  it("keeps unknown bounds as null", () => {
    expect(resolveWindow({ start: { kind: "unknown" }, end: local("2026-12-09T22:00") }, "Etc/UTC").start).toBeNull();
  });
});

describe("compareTimePoints", () => {
  it("orders a zoned time against a local one differently per viewer", () => {
    // GO Battle League change at 13:00 PT vs an event at 20:00 local on the same day.
    const zoned = pt("2026-12-10T13:00");
    const evening = local("2026-12-10T20:00");
    expect(compareTimePoints(evening, zoned, "Europe/London")).toBeLessThan(0);
    expect(compareTimePoints(evening, zoned, "America/Los_Angeles")).toBeGreaterThan(0);
  });

  it("returns null when either side is unknown", () => {
    expect(compareTimePoints({ kind: "unknown" }, local("2026-12-10T20:00"), "Etc/UTC")).toBeNull();
  });
});

describe("isWindowOrdered", () => {
  it("checks local and date bounds", () => {
    expect(isWindowOrdered({ start: local("2026-12-12T14:00"), end: local("2026-12-13T17:00") })).toBe(true);
    expect(isWindowOrdered({ start: local("2026-12-13T17:00"), end: local("2026-12-13T14:00") })).toBe(false);
    expect(isWindowOrdered({ start: date("2026-12-13"), end: date("2026-12-13") })).toBe(true);
    expect(isWindowOrdered({ start: local("2026-12-13T14:00"), end: date("2026-12-13") })).toBe(true);
    expect(isWindowOrdered({ start: date("2026-12-14"), end: local("2026-12-13T20:00") })).toBe(false);
  });

  it("requires a mixed zoned/local window to hold in every zone", () => {
    // 21:00Z start. A viewer at UTC+14 reaches 22:00 local at 08:00Z, before the start.
    expect(isWindowOrdered({ start: pt("2026-12-10T13:00"), end: local("2026-12-10T22:00") })).toBe(false);
    expect(isWindowOrdered({ start: pt("2026-12-10T13:00"), end: local("2026-12-12T22:00") })).toBe(true);
  });

  it("returns null when a bound is unknown", () => {
    expect(isWindowOrdered({ start: { kind: "unknown" }, end: local("2026-12-09T22:00") })).toBeNull();
  });
});
