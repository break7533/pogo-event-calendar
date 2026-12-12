// @vitest-environment node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { civilToInstant } from "../lib/time/index.ts";
import { keyDates, rightNow, type PanelItem } from "./now.ts";
import { WeekSchema } from "./schema/index.ts";

const real = WeekSchema.parse(JSON.parse(await readFile(path.resolve(import.meta.dirname, "../../content/weeks/2026-12-06.json"), "utf8")));
const zone = "Europe/Lisbon";
const at = (day: number, hour: number) => civilToInstant({ year: 2026, month: 12, day, hour, minute: 0 }, zone);
const summary = (items: PanelItem[]) => items.map((item) => `${item.kind}: ${item.title}${"note" in item && item.note ? ` (${item.note})` : ""}`);

describe("rightNow", () => {
  it("Friday evening: Minior's session, Champions running, Community Day next", () => {
    expect(summary(rightNow(real, zone, at(11, 18)))).toEqual([
      "now: Minior Showers: Geminids 2026 (Starlight hours)",
      "running: Pokémon Champions Celebration Event 2026",
      "next: December Community Day 2026 (Extended spawns start)",
    ]);
  });

  it("Saturday afternoon: featured hours first, then running events, then the next session", () => {
    expect(summary(rightNow(real, zone, at(12, 15)))).toEqual([
      "now: December Community Day 2026 (Day one)",
      "running: Pokémon Champions Celebration Event 2026",
      "running: Minior Showers: Geminids 2026",
      "next: Minior Showers: Geminids 2026 (Starlight hours)",
    ]);
  });

  it("keeps long background events out unless they end this week", () => {
    const titles = rightNow(real, zone, at(9, 12)).map((item) => item.title);
    expect(titles).not.toContain("Summer Splash");
    expect(titles.some((title) => title.includes("Duolingo"))).toBe(false);
  });

  it("is empty once the week is over", () => {
    expect(rightNow(real, zone, at(14, 9))).toEqual([]);
  });
});

describe("keyDates", () => {
  it("lists the featured events with their windows, in featured order", () => {
    expect(keyDates(real).map((item) => item.key)).toEqual(real.featuredEventIds);
  });

  it("falls back to the first events by start", () => {
    const items = keyDates({ ...real, featuredEventIds: [] });
    expect(items).toHaveLength(4);
    expect(items[0]?.title).toContain("adidas");
  });
});
