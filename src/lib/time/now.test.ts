import { describe, expect, it } from "vitest";
import { currentOrNextSession, getViewerTimeZone, hasPassed, todayIn, windowStatus } from "./now.ts";
import type { TimePoint, TimeWindow } from "./types.ts";

const t = (iso: string) => Date.parse(iso);
const iso = (instant: number | undefined) => (instant === undefined ? undefined : new Date(instant).toISOString());
const local = (at: string): TimePoint => ({ kind: "local", at });
const date = (on: string): TimePoint => ({ kind: "date", on });

describe("getViewerTimeZone", () => {
  it("reads the machine zone (tests run in Pacific/Chatham, see vitest.config.ts)", () => {
    expect(getViewerTimeZone()).toBe("Pacific/Chatham");
  });
});

describe("todayIn", () => {
  it("depends on the viewer zone near midnight", () => {
    const now = t("2026-12-13T23:30Z");
    expect(todayIn("Europe/London", now)).toBe("2026-12-13");
    expect(todayIn("Asia/Tokyo", now)).toBe("2026-12-14");
    expect(todayIn("America/Los_Angeles", now)).toBe("2026-12-13");
  });
});

describe("hasPassed", () => {
  it("passes exact deadlines at the minute, date-only ones at the end of the day", () => {
    const deadline = local("2026-12-14T20:00");
    expect(hasPassed(deadline, "Europe/London", t("2026-12-14T19:59Z"))).toBe(false);
    expect(hasPassed(deadline, "Europe/London", t("2026-12-14T20:00Z"))).toBe(true);
    expect(hasPassed(date("2026-12-09"), "Europe/London", t("2026-12-09T23:59Z"))).toBe(false);
    expect(hasPassed(date("2026-12-09"), "Europe/London", t("2026-12-10T00:00Z"))).toBe(true);
    expect(hasPassed({ kind: "unknown" }, "Europe/London", t("2026-12-10T00:00Z"))).toBeNull();
  });
});

describe("windowStatus", () => {
  // Starly Spotlight Hour: Tue 8 Dec 18:00–19:00 local.
  const spotlight: TimeWindow = { start: local("2026-12-08T18:00"), end: local("2026-12-08T19:00") };

  it("treats the window as half-open [start, end)", () => {
    expect(windowStatus(spotlight, "Europe/Lisbon", t("2026-12-08T17:59Z"))).toBe("upcoming");
    expect(windowStatus(spotlight, "Europe/Lisbon", t("2026-12-08T18:00Z"))).toBe("active");
    expect(windowStatus(spotlight, "Europe/Lisbon", t("2026-12-08T18:59Z"))).toBe("active");
    expect(windowStatus(spotlight, "Europe/Lisbon", t("2026-12-08T19:00Z"))).toBe("ended");
  });

  it("runs at each viewer's own hour", () => {
    const now = t("2026-12-08T09:30Z"); // 18:30 in Tokyo, 09:30 in Lisbon
    expect(windowStatus(spotlight, "Asia/Tokyo", now)).toBe("active");
    expect(windowStatus(spotlight, "Europe/Lisbon", now)).toBe("upcoming");
  });

  it("counts an unknown start as started and an unknown end as running", () => {
    const shadow: TimeWindow = { start: { kind: "unknown" }, end: local("2026-12-09T22:00") };
    expect(windowStatus(shadow, "Etc/UTC", t("2026-12-01T00:00Z"))).toBe("active");
    expect(windowStatus(shadow, "Etc/UTC", t("2026-12-09T22:00Z"))).toBe("ended");
    const open: TimeWindow = { start: local("2026-12-01T10:00"), end: { kind: "unknown" } };
    expect(windowStatus(open, "Etc/UTC", t("2027-06-01T00:00Z"))).toBe("active");
    expect(windowStatus({ start: { kind: "unknown" }, end: { kind: "unknown" } }, "Etc/UTC", 0)).toBe("unknown");
  });

  it("distinguishes daily sessions from the gaps between them", () => {
    const minior: TimeWindow = { start: date("2026-12-07"), end: date("2026-12-13"), daily: { from: "17:00", to: "21:00" } };
    const zone = "Europe/London";
    expect(windowStatus(minior, zone, t("2026-12-06T18:00Z"))).toBe("upcoming");
    expect(windowStatus(minior, zone, t("2026-12-07T10:00Z"))).toBe("between");
    expect(windowStatus(minior, zone, t("2026-12-09T17:30Z"))).toBe("active");
    expect(windowStatus(minior, zone, t("2026-12-09T21:00Z"))).toBe("between");
    expect(windowStatus(minior, zone, t("2026-12-13T21:30Z"))).toBe("ended");
  });
});

describe("currentOrNextSession", () => {
  const minior: TimeWindow = { start: date("2026-12-07"), end: date("2026-12-13"), daily: { from: "17:00", to: "21:00" } };

  it("returns the running session, else the next one, else null", () => {
    const zone = "Europe/London";
    const running = currentOrNextSession(minior, zone, t("2026-12-09T18:00Z"));
    expect([iso(running?.start), iso(running?.end)]).toEqual(["2026-12-09T17:00:00.000Z", "2026-12-09T21:00:00.000Z"]);
    const next = currentOrNextSession(minior, zone, t("2026-12-09T22:00Z"));
    expect(iso(next?.start)).toBe("2026-12-10T17:00:00.000Z");
    expect(currentOrNextSession(minior, zone, t("2026-12-13T21:00Z"))).toBeNull();
  });

  it("treats a window without daily hours as one session", () => {
    const window: TimeWindow = { start: local("2026-12-08T18:00"), end: local("2026-12-08T19:00") };
    expect(iso(currentOrNextSession(window, "Etc/UTC", t("2026-12-01T00:00Z"))?.start)).toBe("2026-12-08T18:00:00.000Z");
    expect(currentOrNextSession(window, "Etc/UTC", t("2026-12-08T19:00Z"))).toBeNull();
  });
});
