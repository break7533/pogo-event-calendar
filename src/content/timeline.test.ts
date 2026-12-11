// @vitest-environment node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readFixture } from "../../tests/support/fixtures.ts";
import { WeekSchema, type Week } from "./schema/index.ts";
import { buildTimeline, type TimelineDay } from "./timeline.ts";

// The first published week (immutable except corrections[]): Sun 6 – Sun 13 Dec 2026.
const real = WeekSchema.parse(
  JSON.parse(await readFile(path.resolve(import.meta.dirname, "../../content/weeks/2026-12-06.json"), "utf8")),
);
const fixture = WeekSchema.parse(await readFixture("weeks/2026-12-07.json"));

const lines = (days: TimelineDay[]) =>
  Object.fromEntries(days.map((day) => [day.date, day.rows.map((row) => `${row.time ?? "TBA"} ${row.title}${row.note ? ` (${row.note})` : ""} · ${row.tag}`)]));

describe("buildTimeline", () => {
  it("has one group per day, Sunday to Sunday", () => {
    expect(buildTimeline(real).map((day) => day.date)).toEqual([
      "2026-12-06",
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-13",
    ]);
    // The dev fixture predates the Sunday rule (Mon 7 – Sun 13).
    expect(buildTimeline(fixture)).toHaveLength(7);
  });

  it("lists sessions, starts and ends inside the period, and new pools", () => {
    expect(lines(buildTimeline(real))).toEqual({
      "2026-12-06": [],
      "2026-12-07": [
        "06:00–21:00 Dynamax Deino during Max Monday · Max Battles",
        "10:00 Summer Splash (starts) · Event",
        "20:00 Tropical Paradise (ends) · Event",
      ],
      "2026-12-08": [
        "10:00 Pokémon Champions Celebration Event 2026 (starts) · Event",
        "13:00 PST Great League: Mega Edition, Mountain Cup: Great League Edition (new) · GO Battle League Rotation",
      ],
      "2026-12-09": [
        "06:00 Mega Gengar (new) · Mega Raid Rotation",
        "06:00 Pokémon Champions Celebration rotation (new) · Five-Star Raid Rotation",
        "18:00–19:00 Raid Hour · Raid Hour",
      ],
      "2026-12-10": [
        "10:00 Pikachu’s Indonesia Journey 2026 (starts) · Event",
        "18:00–19:00 Starly Spotlight Hour · Spotlight Hour",
      ],
      "2026-12-11": ["17:00–21:00 Minior Showers: Geminids 2026 (Starlight hours) · Event"],
      "2026-12-12": [
        "09:00 December Community Day 2026 (Extended spawns start) · Community Day",
        "14:00–17:00 December Community Day 2026 (Day one) · Community Day",
        "17:00–21:00 Minior Showers: Geminids 2026 (Starlight hours) · Event",
      ],
      "2026-12-13": [
        "14:00–17:00 December Community Day 2026 (Day two) · Community Day",
        "17:00–21:00 Minior Showers: Geminids 2026 (Starlight hours) · Event",
        "21:00 December Community Day 2026 (Extended spawns end) · Community Day",
      ],
    });
  });

  it("leaves out events that run through the whole period", () => {
    const titles = buildTimeline(real).flatMap((day) => day.rows.map((row) => row.title));
    expect(titles).not.toContain("GO Pass: December");
    expect(titles.some((title) => title.includes("Duolingo"))).toBe(false);
  });

  it("moves zoned times into the viewer's zone and keeps the source time", () => {
    const tokyo = buildTimeline(real, "Asia/Tokyo");
    const league = tokyo.flatMap((day) => day.rows.map((row) => ({ date: day.date, row }))).find(({ row }) => row.tag === "GO Battle League Rotation");
    expect(league?.date).toBe("2026-12-09");
    expect(league?.row).toMatchObject({ time: "06:00 GMT+9", original: "Tue 8 Dec · 13:00 PST", dateTime: "2026-12-08T21:00:00.000Z" });
    // Local times are the same wall-clock time for everyone.
    expect(lines(tokyo)["2026-12-09"]).toContain("18:00–19:00 Raid Hour · Raid Hour");
  });

  it("shows a date-only start without a time", () => {
    const week: Week = {
      ...real,
      events: [{ ...real.events[0]!, window: { start: { kind: "date", on: "2026-12-10" }, end: { kind: "date", on: "2026-12-20" } } }],
      rotations: [],
    };
    expect(lines(buildTimeline(week))["2026-12-10"]).toEqual(["TBA Tropical Paradise (starts) · Event"]);
  });
});
