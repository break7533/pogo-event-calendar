import { describe, expect, it } from "vitest";
import { formatDate, formatMonth, formatPeriod, formatTimePoint, formatWindow } from "./format.ts";
import type { TimePoint, TimeWindow } from "./types.ts";

const local = (at: string): TimePoint => ({ kind: "local", at });
const pt = (at: string): TimePoint => ({ kind: "zoned", at, zone: "America/Los_Angeles" });
const date = (on: string): TimePoint => ({ kind: "date", on });
const month = (value: string): TimePoint => ({ kind: "month", month: value });
const unknown: TimePoint = { kind: "unknown" };
const win = (start: TimePoint, end: TimePoint, daily?: TimeWindow["daily"]): TimeWindow =>
  daily ? { start, end, daily } : { start, end };

describe("formatDate / formatMonth", () => {
  it("is day-first with short names by default", () => {
    expect(formatDate("2026-12-13")).toBe("Sun 13 Dec");
    expect(formatDate("2026-12-13", { weekday: "long", month: "long", year: true })).toBe("Sunday 13 December 2026");
    expect(formatDate("2026-12-19", { weekday: "none" })).toBe("19 Dec");
    expect(formatMonth("2027-01")).toBe("January 2027");
  });
});

describe("formatTimePoint", () => {
  it("shows local times as stated", () => {
    expect(formatTimePoint(local("2026-12-13T14:00"))).toEqual({
      text: "Sun 13 Dec · 14:00",
      basis: "local",
      dateTime: "2026-12-13T14:00",
    });
  });

  it("marks missing times and dates as TBA", () => {
    expect(formatTimePoint(date("2026-12-19")).text).toBe("Sat 19 Dec · time TBA");
    expect(formatTimePoint(date("2026-12-19"), { weekday: "none" }).text).toBe("19 Dec · time TBA");
    expect(formatTimePoint(month("2027-01"))).toEqual({ text: "January 2027 · date TBA", basis: "month", dateTime: "2027-01" });
    expect(formatTimePoint(unknown)).toEqual({ text: "TBA", basis: "unknown" });
  });

  it("shows zoned times in their own zone until a viewer zone is known (prerender)", () => {
    expect(formatTimePoint(pt("2026-12-10T13:00"))).toEqual({
      text: "Thu 10 Dec · 13:00 PST",
      basis: "zoned",
      dateTime: "2026-12-10T21:00:00.000Z",
    });
  });

  it("converts zoned times to the viewer zone and keeps the original", () => {
    expect(formatTimePoint(pt("2026-12-10T13:00"), { zone: "Europe/London" })).toEqual({
      text: "Thu 10 Dec · 21:00 GMT",
      basis: "zoned",
      dateTime: "2026-12-10T21:00:00.000Z",
      original: "Thu 10 Dec · 13:00 PST",
    });
    expect(formatTimePoint(pt("2026-12-10T13:00"), { zone: "Asia/Tokyo" }).text).toBe("Fri 11 Dec · 06:00 GMT+9");
  });

  it("never converts local times, whatever the viewer zone", () => {
    expect(formatTimePoint(local("2026-12-13T14:00"), { zone: "Asia/Tokyo" }).text).toBe("Sun 13 Dec · 14:00");
  });
});

describe("formatWindow", () => {
  it("collapses a same-day range", () => {
    expect(formatWindow(win(local("2026-12-13T14:00"), local("2026-12-13T17:00")))).toEqual({ text: "Sun 13 Dec · 14:00–17:00" });
  });

  it("spells out both ends across days", () => {
    expect(formatWindow(win(local("2026-12-12T14:00"), local("2026-12-13T17:00"))).text).toBe(
      "Sat 12 Dec · 14:00 – Sun 13 Dec · 17:00",
    );
  });

  it("shows years when a range crosses a year", () => {
    expect(formatWindow(win(local("2026-12-31T20:00"), local("2027-01-01T02:00"))).text).toBe(
      "Thu 31 Dec 2026 · 20:00 – Fri 1 Jan 2027 · 02:00",
    );
    expect(formatWindow(win(date("2026-12-28"), date("2027-01-03"))).text).toBe(
      "Mon 28 Dec 2026 – Sun 3 Jan 2027 · times TBA",
    );
  });

  it("formats date-only ranges", () => {
    expect(formatWindow(win(date("2026-12-02"), date("2026-12-09"))).text).toBe("Wed 2 – Wed 9 Dec · times TBA");
    expect(formatWindow(win(date("2026-11-29"), date("2026-12-06"))).text).toBe("Sun 29 Nov – Sun 6 Dec · times TBA");
    expect(formatWindow(win(date("2026-12-19"), date("2026-12-19"))).text).toBe("Sat 19 Dec · time TBA");
  });

  it("formats month-only ranges", () => {
    expect(formatWindow(win(month("2027-01"), month("2027-01"))).text).toBe("January 2027 · date TBA");
    expect(formatWindow(win(month("2027-01"), month("2027-02"))).text).toBe("January – February 2027 · dates TBA");
    expect(formatWindow(win(month("2026-12"), month("2027-01"))).text).toBe("December 2026 – January 2027 · dates TBA");
  });

  it("handles unknown bounds", () => {
    expect(formatWindow(win(unknown, local("2026-12-14T20:00"))).text).toBe("Until Mon 14 Dec · 20:00");
    expect(formatWindow(win(local("2026-12-13T14:00"), unknown)).text).toBe("From Sun 13 Dec · 14:00 · end TBA");
    expect(formatWindow(win(unknown, unknown)).text).toBe("Dates TBA");
  });

  it("mixes exact and date-only bounds", () => {
    expect(formatWindow(win(local("2026-12-13T14:00"), date("2026-12-16"))).text).toBe(
      "Sun 13 Dec · 14:00 – Wed 16 Dec · time TBA",
    );
  });

  it("shows daily hours once, after the date range", () => {
    expect(formatWindow(win(date("2026-12-07"), date("2026-12-13"), { from: "17:00", to: "21:00" })).text).toBe(
      "Mon 7 – Sun 13 Dec · daily 17:00–21:00",
    );
    expect(
      formatWindow(win(local("2026-12-12T14:00"), local("2026-12-13T17:00"), { from: "14:00", to: "17:00" })).text,
    ).toBe("Sat 12 – Sun 13 Dec · daily 14:00–17:00");
  });

  it("converts zoned ranges and puts one zone label at the end", () => {
    expect(formatWindow(win(pt("2026-12-01T13:00"), pt("2026-12-15T13:00")), { zone: "Europe/London" })).toEqual({
      text: "Tue 1 Dec · 21:00 – Tue 15 Dec · 21:00 GMT",
      original: "Tue 1 Dec · 13:00 – Tue 15 Dec · 13:00 PST",
    });
  });

  it("labels both ends when the zone abbreviation changes (DST)", () => {
    expect(formatWindow(win(pt("2026-10-31T10:00"), pt("2026-11-02T10:00"))).text).toBe(
      "Sat 31 Oct · 10:00 PDT – Mon 2 Nov · 10:00 PST",
    );
  });
});

describe("formatPeriod", () => {
  it("formats the briefing header", () => {
    expect(formatPeriod("2026-12-13", "2026-12-20")).toBe("Sunday 13 – Sunday 20 December 2026");
    expect(formatPeriod("2026-11-29", "2026-12-06")).toBe("Sunday 29 November – Sunday 6 December 2026");
    expect(formatPeriod("2026-12-27", "2027-01-03")).toBe("Sunday 27 December 2026 – Sunday 3 January 2027");
  });

  it("has a compact form for small screens", () => {
    expect(formatPeriod("2026-12-13", "2026-12-20", { compact: true })).toBe("13–20 Dec");
    expect(formatPeriod("2026-11-29", "2026-12-06", { compact: true })).toBe("29 Nov – 6 Dec");
    expect(formatPeriod("2026-12-27", "2027-01-03", { compact: true })).toBe("27 Dec 2026 – 3 Jan 2027");
  });
});
