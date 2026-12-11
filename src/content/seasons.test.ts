// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFixture } from "../../tests/support/fixtures.ts";
import { civilToInstant } from "../lib/time/index.ts";
import { SeasonSchema, type Season } from "./schema/index.ts";
import { getActiveSeason, nextSeason, onPrimary, themeCss, themeSeasons, toBound, weekSeasonId } from "./seasons.ts";

const example = SeasonSchema.parse(await readFixture("seasons/example-season.json"));
const later: Season = { ...example, id: "later-season", name: "Later Season", startsAt: { kind: "local", at: "2027-03-01T10:00" }, endsAt: { kind: "local", at: "2027-06-01T10:00" } };
const zone = "Europe/Lisbon";
const at = (year: number, month: number, day: number, hour = 12) => civilToInstant({ year, month, day, hour, minute: 0 }, zone);

describe("getActiveSeason / nextSeason", () => {
  it("is active from its start (inclusive) to its end (exclusive), in the viewer's zone", () => {
    expect(getActiveSeason([example, later], zone, at(2026, 12, 1, 9))).toBeNull();
    expect(getActiveSeason([example, later], zone, at(2026, 12, 1, 10))?.id).toBe("example-season");
    expect(getActiveSeason([example, later], zone, at(2027, 3, 1, 10))?.id).toBe("later-season");
    expect(getActiveSeason([], zone, at(2026, 12, 11))).toBeNull();
  });

  it("names the next season to start", () => {
    expect(nextSeason([later, example], zone, at(2026, 11, 1))?.id).toBe("example-season");
    expect(nextSeason([later, example], zone, at(2026, 12, 11))?.id).toBe("later-season");
    expect(nextSeason([later, example], zone, at(2027, 4, 1))).toBeNull();
  });
});

describe("palette", () => {
  it("picks the text color on the primary by contrast", () => {
    expect(onPrimary("#3E4C6B")).toBe("#FFFFFF");
    expect(onPrimary("#F2D16B")).toBe("#1D1C1A");
  });

  it("writes every token as a --season-* property", () => {
    expect(themeCss(example.theme!.light)).toBe(
      ":root:root{--season-primary:#3E4C6B;--season-secondary:#C9D1E3;--season-accent:#E8ECF5;--season-background:#F5F7FB;--season-surface:#FFFFFF;--season-text:#1D2433;--season-border:#D5DBE8;--season-on-primary:#FFFFFF}",
    );
  });
});

describe("bounds for the head script", () => {
  it("keeps local times as wall clock and zoned times as instants; date and month ends cover the whole day or month", () => {
    expect(toBound({ kind: "local", at: "2026-12-01T10:00" }, "start")).toEqual({ local: "2026-12-01T10:00" });
    expect(toBound({ kind: "zoned", at: "2026-12-01T10:00", zone: "America/Los_Angeles" }, "start")).toEqual({ utc: Date.UTC(2026, 11, 1, 18, 0) });
    expect(toBound({ kind: "date", on: "2027-02-28" }, "end")).toEqual({ local: "2027-03-01T00:00" });
    expect(toBound({ kind: "month", month: "2027-02" }, "end")).toEqual({ local: "2027-03-01T00:00" });
    expect(toBound({ kind: "unknown" }, "end")).toBeNull();
  });

  it("gives seasons without a theme no css", () => {
    const plain: Season = { ...example };
    delete plain.theme;
    expect(themeSeasons([plain])[0]?.css).toBeNull();
  });
});

describe("weekSeasonId", () => {
  it("is the week's season when it is registered, else null", () => {
    const week = (id: string | null) => ({ season: { currentSeasonId: id, status: "known" as const } });
    expect(weekSeasonId(week("example-season"), [example])).toBe("example-season");
    expect(weekSeasonId(week("daydream-destinations"), [example])).toBeNull();
    expect(weekSeasonId(week(null), [example])).toBeNull();
  });
});
