import { describe, expect, it } from "vitest";
import { compareItems, identityKey, newsMovedTo, sameItem, titleOverlap, type Identifiable } from "./identity.ts";
import type { NewsItem, Week } from "./schema/index.ts";

const item = (id: string, title: string, category = "event", on = "2026-12-11"): Identifiable => ({
  id,
  title,
  category,
  start: { kind: "date", on },
});

describe("titleOverlap", () => {
  it("ignores case, accents, punctuation and stop words", () => {
    expect(titleOverlap("Pokémon GO Tour: Alola", "pokemon go tour alola")).toBe(1);
    expect(titleOverlap("Minior Showers: Geminids", "Minior Showers")).toBeCloseTo(2 / 3);
    expect(titleOverlap("Raid Hour", "Spotlight Hour")).toBeCloseTo(1 / 3);
  });
});

describe("sameItem", () => {
  it("matches by id, or by category + start + similar title", () => {
    expect(sameItem(item("a", "X"), item("a", "Y", "raid-day", "2027-01-01"))).toBe(true);
    expect(sameItem(item("minior-showers-geminids-2026-12-11", "Minior Showers: Geminids"), item("minior-showers-2026-12-11", "Minior Showers"))).toBe(true);
  });

  it("needs the same category and start", () => {
    expect(sameItem(item("a", "Minior Showers", "event"), item("b", "Minior Showers", "seasonal-event"))).toBe(false);
    expect(sameItem(item("a", "Minior Showers", "event", "2026-12-11"), item("b", "Minior Showers", "event", "2026-12-12"))).toBe(false);
  });

  it("does not match different titles on the same day", () => {
    expect(sameItem(item("a", "Raid Hour", "raid-hour"), item("b", "Spotlight Hour", "raid-hour"))).toBe(false);
  });
});

describe("identityKey", () => {
  it("combines category, start and sorted title tokens", () => {
    expect(identityKey(item("x", "Minior Showers: Geminids"))).toBe("event|2026-12-11|geminids-minior-showers");
  });
});

describe("compareItems", () => {
  it("labels new and continuing items and lists the ones that disappeared", () => {
    const previous = [item("cd-2026-12-12", "December Community Day", "community-day", "2026-12-12"), item("minior-showers-geminids-2026-12-11", "Minior Showers: Geminids"), item("tropical", "Tropical Paradise", "event", "2026-12-01")];
    const current = [item("cd-2026-12-12", "December Community Day", "community-day", "2026-12-12"), item("minior-showers-2026-12-11", "Minior Showers"), item("raid-day-2026-12-19", "Clone Raid Day", "raid-day", "2026-12-19")];
    expect(compareItems(previous, current)).toEqual({
      current: [
        { id: "cd-2026-12-12", status: "continuing", previousId: "cd-2026-12-12", matchedBy: "id" },
        { id: "minior-showers-2026-12-11", status: "continuing", previousId: "minior-showers-geminids-2026-12-11", matchedBy: "identity" },
        { id: "raid-day-2026-12-19", status: "new" },
      ],
      missing: ["tropical"],
    });
  });

  it("prefers an exact id match over an identity match", () => {
    const previous = [item("a", "Minior Showers"), item("b", "Minior Showers")];
    const current = [item("b", "Minior Showers")];
    expect(compareItems(previous, current)).toEqual({
      current: [{ id: "b", status: "continuing", previousId: "b", matchedBy: "id" }],
      missing: ["a"],
    });
  });
});

describe("newsMovedTo (PR #41: last week's news that became events or rotation pools)", () => {
  const local = (at: string) => ({ kind: "local" as const, at });
  const news = (id: string, title: string, start: string) => ({ id, title, occurs: { start: local(start), end: local(start) } }) as unknown as NewsItem;
  const week = {
    events: [
      { id: "dynamax-eevee-during-max-monday-2026-12-14", title: "Dynamax Eevee during Max Monday", window: { start: local("2026-12-14T06:00") } },
      { id: "choose-your-path-2026-12-15", title: "Choose Your Path", window: { start: local("2026-12-15T10:00") } },
    ],
    rotations: [
      { title: "Five-star raid rotation", entries: [{ pokemon: [{ name: "Ho-Oh" }], window: { start: local("2026-12-16T06:00") } }] },
      { title: "GO Battle League rotation", entries: [{ leagues: ["Ultra League: Mega Edition", "Holiday Cup: Great League Edition"], window: { start: local("2026-12-15T13:00") } }] },
    ],
  } as unknown as Week;

  it.each([
    [news("dynamax-eevee-during-max-monday-2026-12-14", "Dynamax Eevee during Max Monday", "2026-12-14T06:00"), 'event "Dynamax Eevee during Max Monday"'],
    [news("choose-your-path-daydream-destinations-2026-12-15", "Choose Your Path: Daydream Destinations", "2026-12-15T10:00"), 'event "Choose Your Path"'],
    [news("ho-oh-in-five-star-raid-battles-2026-12-16", "Ho-Oh in Five-Star Raid Battles", "2026-12-16T06:00"), 'rotation "Five-star raid rotation"'],
    [news("ultra-league-mega-edition-and-holiday-cup-2026-12-15", "Ultra League: Mega Edition and Holiday Cup: Great League Edition", "2026-12-15T13:00"), 'rotation "GO Battle League rotation"'],
  ])("%#: finds where it went", (item, where) => {
    expect(newsMovedTo(item, week)).toBe(where);
  });

  it("is null when nothing this week starts that day with that name", () => {
    expect(newsMovedTo(news("choose-your-path-daydream-destinations-2027-01-26", "Choose Your Path: Daydream Destinations", "2027-01-26T10:00"), week)).toBeNull();
  });
});
