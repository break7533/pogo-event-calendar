import { describe, expect, it } from "vitest";
import { dailySessions } from "./sessions.ts";
import type { TimePoint, TimeWindow } from "./types.ts";

const local = (at: string): TimePoint => ({ kind: "local", at });
const date = (on: string): TimePoint => ({ kind: "date", on });
const ats = (window: TimeWindow) =>
  dailySessions(window)?.map(({ start, end }) => [
    "at" in start ? start.at : start.kind,
    "at" in end ? end.at : end.kind,
  ]);

describe("dailySessions", () => {
  it("expands daily hours over every day of a date range", () => {
    // Minior Showers: 7–13 Dec, daily 17:00–21:00.
    const sessions = ats({ start: date("2026-12-07"), end: date("2026-12-13"), daily: { from: "17:00", to: "21:00" } });
    expect(sessions).toHaveLength(7);
    expect(sessions?.[0]).toEqual(["2026-12-07T17:00", "2026-12-07T21:00"]);
    expect(sessions?.at(-1)).toEqual(["2026-12-13T17:00", "2026-12-13T21:00"]);
  });

  it("gives a two-day Community Day one session per day", () => {
    const window: TimeWindow = {
      start: local("2026-12-12T14:00"),
      end: local("2026-12-13T17:00"),
      daily: { from: "14:00", to: "17:00" },
    };
    expect(ats(window)).toEqual([
      ["2026-12-12T14:00", "2026-12-12T17:00"],
      ["2026-12-13T14:00", "2026-12-13T17:00"],
    ]);
  });

  it("clips the first and last session to exact start and end times", () => {
    const window: TimeWindow = {
      start: local("2026-12-07T18:00"),
      end: local("2026-12-09T19:00"),
      daily: { from: "17:00", to: "21:00" },
    };
    expect(ats(window)).toEqual([
      ["2026-12-07T18:00", "2026-12-07T21:00"],
      ["2026-12-08T17:00", "2026-12-08T21:00"],
      ["2026-12-09T17:00", "2026-12-09T19:00"],
    ]);
  });

  it("drops sessions clipped to nothing", () => {
    const window: TimeWindow = {
      start: local("2026-12-07T22:00"),
      end: local("2026-12-08T21:00"),
      daily: { from: "17:00", to: "21:00" },
    };
    expect(ats(window)).toEqual([["2026-12-08T17:00", "2026-12-08T21:00"]]);
  });

  it("runs past midnight when `to` is before `from`", () => {
    const window: TimeWindow = { start: date("2026-12-07"), end: date("2026-12-08"), daily: { from: "21:00", to: "02:00" } };
    expect(ats(window)).toEqual([
      ["2026-12-07T21:00", "2026-12-08T02:00"],
      ["2026-12-08T21:00", "2026-12-09T02:00"],
    ]);
  });

  it("keeps a zoned window's zone on every session", () => {
    const sessions = dailySessions({
      start: { kind: "zoned", at: "2026-12-07T10:00", zone: "America/Los_Angeles" },
      end: { kind: "zoned", at: "2026-12-08T18:00", zone: "America/Los_Angeles" },
      daily: { from: "10:00", to: "18:00" },
    });
    expect(sessions?.map((session) => session.start)).toEqual([
      { kind: "zoned", at: "2026-12-07T10:00", zone: "America/Los_Angeles" },
      { kind: "zoned", at: "2026-12-08T10:00", zone: "America/Los_Angeles" },
    ]);
  });

  it("uses whole months as day ranges", () => {
    const sessions = dailySessions({
      start: { kind: "month", month: "2027-02" },
      end: { kind: "month", month: "2027-02" },
      daily: { from: "10:00", to: "11:00" },
    });
    expect(sessions).toHaveLength(28);
  });

  it("returns null without daily hours or with an unknown bound", () => {
    expect(dailySessions({ start: date("2026-12-07"), end: date("2026-12-13") })).toBeNull();
    expect(dailySessions({ start: { kind: "unknown" }, end: date("2026-12-13"), daily: { from: "17:00", to: "21:00" } })).toBeNull();
  });
});
