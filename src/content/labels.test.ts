// @vitest-environment node
import { describe, expect, it } from "vitest";
import { encounterKindLabel, entryName, pokemonMarks, sharedShinyLabel, shinyLabel, simultaneousLabel, windowName } from "./labels.ts";

describe("labels", () => {
  it("words shiny availability and odds", () => {
    expect(shinyLabel({ availability: "available", odds: "boosted" })).toBe("Shiny · boosted odds");
    expect(shinyLabel({ availability: "available", odds: "standard" })).toBe("Shiny");
    expect(shinyLabel({ availability: "available", odds: "not-announced" })).toBe("Shiny · odds not announced");
    expect(shinyLabel({ availability: "unavailable" })).toBe("No Shiny");
    expect(shinyLabel({ availability: "unknown" })).toBeNull();
    expect(shinyLabel(undefined)).toBeNull();
  });

  it("lists a Pokémon's marks in a fixed order", () => {
    expect(
      pokemonMarks({ name: "Minior", species: "minior", shiny: { availability: "available" }, rarer: true, specialBackground: true, hemisphere: "southern" }),
    ).toEqual(["Shiny", "Rarer", "Special Background", "Southern Hemisphere"]);
    expect(pokemonMarks({ name: "Starly", species: "starly" })).toEqual([]);
  });

  it("says a Shiny mark once when every Pokémon in a list shares it", () => {
    const shiny = { availability: "available" as const, odds: "not-announced" as const };
    expect(sharedShinyLabel([{ name: "Zorua", species: "zorua", shiny }, { name: "Sobble", species: "sobble", shiny }])).toBe("Shiny · odds not announced");
    expect(sharedShinyLabel([{ name: "Zorua", species: "zorua", shiny }, { name: "Gible", species: "gible" }])).toBeNull();
    expect(sharedShinyLabel([{ name: "Zorua", species: "zorua", shiny }])).toBeNull();
  });

  it("names encounter groups by raid tier, else by kind", () => {
    expect(encounterKindLabel({ label: "x", kind: "raid", raidTier: "shadow-5", pokemon: [] })).toBe("Five-star Shadow raids");
    expect(encounterKindLabel({ label: "x", kind: "pokestop", pokemon: [] })).toBe("PokéStops");
  });

  it("names windows by label, else by id", () => {
    expect(windowName({ label: "Featured hours", start: { kind: "unknown" }, end: { kind: "unknown" } })).toBe("Featured hours");
    expect(windowName({ id: "extended-spawns", start: { kind: "unknown" }, end: { kind: "unknown" } })).toBe("Extended spawns");
    expect(windowName({ start: { kind: "unknown" }, end: { kind: "unknown" } })).toBeUndefined();
  });

  it("names rotation entries by Pokémon, leagues, then label", () => {
    const window = { start: { kind: "unknown" as const }, end: { kind: "unknown" as const } };
    expect(entryName({ window, label: "L", pokemon: [{ name: "Regidrago", species: "regidrago" }] })).toBe("Regidrago");
    expect(entryName({ window, label: "L", leagues: ["Great League", "Mountain Cup"] })).toBe("Great League, Mountain Cup");
    expect(entryName({ window, label: "L" })).toBe("L");
    expect(simultaneousLabel(false)).toBe("Not all available at the same time");
    expect(simultaneousLabel(undefined)).toBeNull();
  });
});
