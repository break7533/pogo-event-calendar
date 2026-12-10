import { describe, expect, it } from "vitest";
import {
  addDays,
  dayOfWeek,
  daysBetween,
  daysInMonth,
  eachDay,
  firstDayOfNextMonth,
  lastDayOfMonth,
  parseIsoDate,
  parseLocalDateTime,
  parseTimeOfDay,
  parseYearMonth,
  toIsoDate,
  toLocalDateTime,
} from "./civil.ts";

describe("parsing", () => {
  it("accepts real calendar dates only", () => {
    expect(parseIsoDate("2026-12-13")).toEqual({ year: 2026, month: 12, day: 13 });
    expect(parseIsoDate("2028-02-29")).toEqual({ year: 2028, month: 2, day: 29 });
    for (const bad of ["2026-02-29", "2026-13-01", "2026-00-10", "2026-04-31", "2026-12-1", "26-12-13", "2026/12/13", ""]) {
      expect(parseIsoDate(bad), bad).toBeNull();
    }
  });

  it("accepts YYYY-MM-DDTHH:MM date-times only (no seconds, offset or space)", () => {
    expect(parseLocalDateTime("2026-12-13T14:00")).toEqual({ year: 2026, month: 12, day: 13, hour: 14, minute: 0 });
    for (const bad of [
      "2026-12-13T24:00",
      "2026-12-13T14:60",
      "2026-12-13 14:00",
      "2026-12-13T14:00:00",
      "2026-12-13T14:00Z",
      "2026-12-13T14:00+01:00",
      "2026-02-30T10:00",
    ]) {
      expect(parseLocalDateTime(bad), bad).toBeNull();
    }
  });

  it("accepts HH:MM times from 00:00 to 23:59", () => {
    expect(parseTimeOfDay("00:00")).toEqual({ hour: 0, minute: 0 });
    expect(parseTimeOfDay("23:59")).toEqual({ hour: 23, minute: 59 });
    for (const bad of ["24:00", "7:00", "17:5", "17h00"]) expect(parseTimeOfDay(bad), bad).toBeNull();
  });

  it("accepts YYYY-MM months", () => {
    expect(parseYearMonth("2027-01")).toEqual({ year: 2027, month: 1 });
    for (const bad of ["2027-13", "2027-1", "2027-01-01"]) expect(parseYearMonth(bad), bad).toBeNull();
  });

  it("round-trips through the string forms", () => {
    expect(toIsoDate({ year: 2027, month: 1, day: 3 })).toBe("2027-01-03");
    expect(toLocalDateTime({ year: 2026, month: 3, day: 8, hour: 2, minute: 5 })).toBe("2026-03-08T02:05");
  });
});

describe("calendar arithmetic", () => {
  it("counts days in a month, including leap years", () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2100, 2)).toBe(28);
    expect(daysInMonth(2026, 12)).toBe(31);
  });

  it("adds days across month, year and leap-day boundaries", () => {
    expect(addDays("2026-12-13", 7)).toBe("2026-12-20");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("rejects invalid input instead of guessing", () => {
    expect(() => addDays("2026-02-30", 1)).toThrow(RangeError);
  });

  it("knows the weekday (0 = Sunday)", () => {
    expect(dayOfWeek("2026-12-13")).toBe(0);
    expect(dayOfWeek("2026-12-07")).toBe(1);
    expect(dayOfWeek("2027-01-01")).toBe(5);
  });

  it("lists the 8 days of a Sunday-to-Sunday briefing", () => {
    const days = eachDay("2026-12-13", "2026-12-20");
    expect(days).toHaveLength(8);
    expect(days[0]).toBe("2026-12-13");
    expect(days.at(-1)).toBe("2026-12-20");
    expect(eachDay("2026-12-20", "2026-12-13")).toEqual([]);
    expect(daysBetween("2026-12-13", "2026-12-20")).toBe(7);
  });

  it("finds month boundaries", () => {
    expect(firstDayOfNextMonth("2026-12")).toBe("2027-01-01");
    expect(firstDayOfNextMonth("2027-01")).toBe("2027-02-01");
    expect(lastDayOfMonth("2028-02")).toBe("2028-02-29");
  });
});
