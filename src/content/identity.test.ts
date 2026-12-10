import { describe, expect, it } from "vitest";
import { compareItems, identityKey, sameItem, titleOverlap, type Identifiable } from "./identity.ts";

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
