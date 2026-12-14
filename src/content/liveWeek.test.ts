// @vitest-environment node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { civilToInstant } from "../lib/time/index.ts";
import { itemEnded, liveFeatured, liveHighlights, livePriorities, promotionCandidates } from "./liveWeek.ts";
import { WeekSchema } from "./schema/index.ts";

const week = WeekSchema.parse(JSON.parse(await readFile(path.resolve(import.meta.dirname, "../../content/weeks/2026-12-13.json"), "utf8")));
const zone = "Europe/Lisbon";
const at = (day: number, hour: number) => ({ zone, now: civilToInstant({ year: 2026, month: 12, day, hour, minute: 0 }, zone) });

const sundayAfternoon = at(13, 15); // Community Day day two is running
const mondayMorning = at(14, 9); // Community Day has ended
const tuesdayMorning = at(15, 9); // the Champions Celebration has ended too
const ids = (items: { id: string }[]) => items.map((item) => item.id);

describe("itemEnded", () => {
  it("follows the event window, and a rotation only when every pool has ended", () => {
    expect(itemEnded(week, "december-community-day-2026-12-12", sundayAfternoon)).toBe(false);
    expect(itemEnded(week, "december-community-day-2026-12-12", mondayMorning)).toBe(true);
    expect(itemEnded(week, "five-star-raids-2026-12-13", at(16, 9))).toBe(false);
    expect(itemEnded(week, "five-star-raids-2026-12-13", at(23, 9))).toBe(true);
    expect(itemEnded(week, "no-such-item", mondayMorning)).toBe(false);
  });
});

describe("liveFeatured", () => {
  it("keeps the briefing's featured events while none has ended", () => {
    expect(ids(liveFeatured(week, sundayAfternoon))).toEqual(week.featuredEventIds);
  });

  it("drops ended ones and fills each free slot from the briefing's ranking", () => {
    // Worth doing: Community Day (ended), rotations (not events), Clone Raid Day (featured), Ho-Oh Raid Hour, …
    expect(ids(liveFeatured(week, mondayMorning))).toEqual(["clone-special-raid-day-2026-12-19", "pokemon-champions-celebration-event-2026-12-08", "ho-oh-raid-hour-2026-12-16"]);
    expect(ids(liveFeatured(week, tuesdayMorning))).toEqual(["clone-special-raid-day-2026-12-19", "ho-oh-raid-hour-2026-12-16", "choose-your-path-daydream-destinations-2026-12-15"]);
  });

  it("falls back to the soonest global event that has not started, never a GO Pass", () => {
    const bare = { ...week, priorities: [], highlights: week.highlights.map((highlight) => ({ ...highlight, refId: "five-star-raids-2026-12-13" })) };
    expect(ids(promotionCandidates(bare, mondayMorning)).slice(0, 2)).toEqual(["choose-your-path-daydream-destinations-2026-12-15", "ho-oh-raid-hour-2026-12-16"]);
    expect(ids(promotionCandidates(week, mondayMorning))).not.toContain("go-pass-december-2026-12-01");
  });
});

describe("liveHighlights", () => {
  it("replaces an ended highlight with the next promoted event and renumbers", () => {
    const rows = liveHighlights(week, mondayMorning);
    expect(rows.map((row) => [row.rank, row.refId, row.promoted])).toEqual([
      [1, "clone-special-raid-day-2026-12-19", false],
      [2, "five-star-raids-2026-12-13", false],
      [3, "ho-oh-raid-hour-2026-12-16", true],
    ]);
    expect(rows[2]?.text).toBe(week.events.find((event) => event.id === "ho-oh-raid-hour-2026-12-16")?.summary);
  });

  it("keeps an ended highlight, last and marked, when nothing can replace it", () => {
    const afterTheWeek = at(24, 9);
    const rows = liveHighlights(week, afterTheWeek);
    expect(rows).toHaveLength(3);
    expect(rows.filter((row) => row.ended).map((row) => row.refId)).toEqual(["clone-special-raid-day-2026-12-19", "december-community-day-2026-12-12"]);
  });
});

describe("livePriorities", () => {
  it("moves priorities whose items have all ended to the end", () => {
    const rows = livePriorities(week, mondayMorning);
    expect(rows.at(-1)).toMatchObject({ title: "Community Day evolutions", ended: true });
    expect(rows.filter((row) => row.ended)).toHaveLength(1);
    expect(livePriorities(week, sundayAfternoon).every((row) => !row.ended)).toBe(true);
  });
});
