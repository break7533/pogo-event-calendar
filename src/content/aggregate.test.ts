// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFixture } from "../../tests/support/fixtures.ts";
import { civilToInstant } from "../lib/time/index.ts";
import { calendarEntries, filterEntries, isDated, monthOf, newsEntries } from "./aggregate.ts";
import { WeekSchema, type Week } from "./schema/index.ts";

const dec06 = WeekSchema.parse(await readFixture("probe/baseline-2026-12-06.json"));
const winter = dec06.news.find((item) => item.id === "winter-holiday-2026-12-22")!;
const raidHour = dec06.events.find((event) => event.id === "raid-hour-2026-12-09")!;
const communityDay = dec06.events.find((event) => event.id === "december-community-day-2026-12-12")!;

/** The next week: Community Day updated, Raid Hour under another id, Winter Holiday now an event, one new event. */
const dec13: Week = {
  ...dec06,
  id: "2026-12-13",
  startsOn: "2026-12-13",
  endsOn: "2026-12-20",
  events: [
    { ...communityDay, summary: "Updated summary from the newer week." },
    { ...raidHour, id: "raid-hour-wednesday-2026-12-09" },
    { ...communityDay, id: "winter-holiday-2026-12-22", title: winter.title, category: "seasonal-event", window: winter.occurs, windows: [] },
    { ...raidHour, id: "brand-new-event-2026-12-18", title: "Brand New Event", category: "event", window: { start: { kind: "local", at: "2026-12-18T10:00" }, end: { kind: "local", at: "2026-12-18T12:00" } } },
  ],
  news: dec06.news.filter((item) => item.id !== winter.id),
};

const ids = (entries: { id: string }[]) => entries.map((entry) => entry.id);

describe("calendarEntries", () => {
  it("lists every event once, plus dated news that has no event", () => {
    const entries = calendarEntries([dec06]);
    expect(entries.filter((entry) => entry.kind === "event")).toHaveLength(dec06.events.length);
    expect(entries.filter((entry) => entry.kind === "news")).toHaveLength(dec06.news.filter(isDated).length);
  });

  it("keeps the newest week's copy and merges ids that differ but match by identity", () => {
    const entries = calendarEntries([dec06, dec13]);
    const cd = entries.filter((entry) => entry.title === communityDay.title);
    expect(cd).toHaveLength(1);
    expect(cd[0]).toMatchObject({ summary: "Updated summary from the newer week.", weekId: "2026-12-13" });
    expect(entries.filter((entry) => entry.category === "raid-hour" && entry.window.start.kind === "local" && entry.window.start.at === "2026-12-09T18:00")).toHaveLength(1);
  });

  it("shows a news item that became an event as the event only", () => {
    const entries = calendarEntries([dec06, dec13]).filter((entry) => entry.title === winter.title);
    expect(entries).toEqual([expect.objectContaining({ kind: "event", weekId: "2026-12-13" })]);
    expect(ids(newsEntries([dec06, dec13]))).not.toContain(winter.id);
  });

  it("picks up a new week file with no code change", () => {
    expect(ids(calendarEntries([dec06]))).not.toContain("brand-new-event-2026-12-18");
    expect(ids(calendarEntries([dec06, dec13]))).toContain("brand-new-event-2026-12-18");
  });

  it("is sorted by start", () => {
    const starts = calendarEntries([dec06, dec13]).map((entry) => monthOf(entry.window));
    expect(starts).toEqual([...starts].sort());
  });
});

describe("newsEntries", () => {
  it("carries the sources of the week it came from", () => {
    const clone = newsEntries([dec06]).find((item) => item.id === "clone-special-raid-day-2026-12-19");
    expect(clone?.weekId).toBe("2026-12-06");
    expect(clone?.sources.map((source) => source.id)).toEqual(clone?.sourceIds);
  });
});

describe("monthOf", () => {
  it("groups by the start's month, unknown starts last", () => {
    expect(monthOf({ start: { kind: "local", at: "2026-12-12T14:00" }, end: { kind: "unknown" } })).toBe("2026-12");
    expect(monthOf({ start: { kind: "month", month: "2027-02" }, end: { kind: "unknown" } })).toBe("2027-02");
    expect(monthOf({ start: { kind: "unknown" }, end: { kind: "unknown" } })).toBe("tba");
  });
});

describe("filterEntries", () => {
  const zone = "Europe/Lisbon";
  const now = civilToInstant({ year: 2026, month: 12, day: 11, hour: 12, minute: 0 }, zone);
  const entries = calendarEntries([dec06]);
  const titles = (range: "upcoming" | "week" | "30d" | "all", category: null | "raid-day" = null) =>
    filterEntries(entries, { category, range }, zone, now).map((entry) => entry.title);

  it("upcoming hides what has ended; all keeps it", () => {
    expect(titles("upcoming")).not.toContain("Raid Hour");
    expect(titles("upcoming")).toContain(communityDay.title);
    expect(titles("all")).toContain("Raid Hour");
  });

  it("limits to the next 7 or 30 days", () => {
    expect(titles("week")).toContain(communityDay.title);
    expect(titles("week")).not.toContain("Clone Special Raid Day");
    expect(titles("30d")).toContain("Clone Special Raid Day");
  });

  it("filters by category", () => {
    expect(new Set(filterEntries(entries, { category: "raid-day", range: "all" }, zone, now).map((entry) => entry.category))).toEqual(new Set(["raid-day"]));
  });
});
