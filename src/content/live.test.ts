// @vitest-environment node
import { describe, expect, it } from "vitest";
import { civilToInstant } from "../lib/time/index.ts";
import { deadlinePassed, isStale, rowLiveStatus, windowLiveStatus } from "./live.ts";

const zone = "Europe/Lisbon";
const at = (iso: string) => civilToInstant({ year: Number(iso.slice(0, 4)), month: Number(iso.slice(5, 7)), day: Number(iso.slice(8, 10)), hour: Number(iso.slice(11, 13)), minute: Number(iso.slice(14, 16)) }, zone);
const hour = { start: { kind: "local" as const, at: "2026-12-09T18:00" }, end: { kind: "local" as const, at: "2026-12-09T19:00" } };

describe("live status", () => {
  it("is now during a window, ended after it, nothing before", () => {
    expect(windowLiveStatus(hour, zone, at("2026-12-09T17:59"))).toBeNull();
    expect(windowLiveStatus(hour, zone, at("2026-12-09T18:30"))).toBe("now");
    expect(windowLiveStatus(hour, zone, at("2026-12-09T19:00"))).toBe("ended");
  });

  it("labels timeline sessions and ends; never starts or new pools", () => {
    const now = at("2026-12-10T12:00");
    expect(rowLiveStatus({ kind: "session", at: hour.start, end: hour.end }, zone, now)).toBe("ended");
    expect(rowLiveStatus({ kind: "end", at: { kind: "local", at: "2026-12-07T20:00" } }, zone, now)).toBe("ended");
    expect(rowLiveStatus({ kind: "start", at: { kind: "local", at: "2026-12-08T10:00" } }, zone, now)).toBeNull();
    expect(rowLiveStatus({ kind: "pool", at: { kind: "local", at: "2026-12-09T06:00" } }, zone, now)).toBeNull();
  });

  it("knows passed deadlines, and a week that is over for the viewer", () => {
    expect(deadlinePassed({ kind: "local", at: "2026-12-13T21:00" }, zone, at("2026-12-13T21:00"))).toBe(true);
    expect(deadlinePassed({ kind: "unknown" }, zone, at("2026-12-13T21:00"))).toBe(false);
    expect(isStale({ endsOn: "2026-12-13" }, zone, at("2026-12-13T23:59"))).toBe(false);
    expect(isStale({ endsOn: "2026-12-13" }, zone, at("2026-12-14T00:00"))).toBe(true);
  });
});
