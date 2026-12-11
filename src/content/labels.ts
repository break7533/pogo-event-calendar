/**
 * Display words for enum values and small derived facts (spec §7). One place, so every page
 * says "Single source" or "Five-star raids" the same way.
 */
import type { EncounterGroup, Event, NewsItem, PokemonRef, RotationEntry, Scope, Shiny, Verification } from "./schema/index.ts";
import type { TimeWindow } from "../lib/time/index.ts";

export const SCOPE_LABELS: Record<Scope, string> = { global: "Global", "in-person": "In person", regional: "Regional" };

/** Only statuses worth flagging; "scheduled" is the normal case and shows nothing. */
export const STATUS_LABELS: Record<Event["status"], string | null> = {
  scheduled: null,
  announced: "Announced",
  cancelled: "Cancelled",
  postponed: "Postponed",
};

export const CONFIRMATION_LABELS: Record<NewsItem["confirmation"], string> = {
  "confirmed-dated": "Date confirmed",
  "confirmed-details-pending": "Details pending",
};

export const VERIFICATION_LABELS: Record<Verification, string> = {
  official: "Official",
  corroborated: "Corroborated",
  "single-source": "Single source",
  unverified: "Unverified",
  disputed: "Disputed",
};

/** Page notice when every item shares one verification level (spec §7 "shared status"). */
export const VERIFICATION_NOTICES: Record<Verification, string> = {
  official: "Every item this week is confirmed by an official Pokémon GO post.",
  corroborated: "Every item this week is confirmed by two independent trackers; no official post yet.",
  "single-source": "Every item this week comes from a single tracker; no official post yet.",
  unverified: "Nothing this week has been checked against a source yet.",
  disputed: "Sources disagree on every item this week; check the official posts before planning.",
};

const RAID_TIERS: Record<NonNullable<EncounterGroup["raidTier"]>, string> = {
  "1": "One-star raids",
  "3": "Three-star raids",
  "5": "Five-star raids",
  mega: "Mega raids",
  "shadow-5": "Five-star Shadow raids",
};

const ENCOUNTER_KINDS: Record<EncounterGroup["kind"], string> = {
  featured: "Featured",
  wild: "Wild",
  raid: "Raids",
  egg: "Eggs",
  research: "Research",
  pokestop: "PokéStops",
  "max-battle": "Max Battles",
};

/** "Five-star raids" for a raid group with a tier, otherwise the kind ("Wild", "Eggs"…). */
export function encounterKindLabel(group: EncounterGroup): string {
  return group.raidTier ? RAID_TIERS[group.raidTier] : ENCOUNTER_KINDS[group.kind];
}

/** Short marks after a Pokémon's name: shiny, rarer, Special Background, hemisphere. */
export function pokemonMarks(pokemon: PokemonRef, { shiny: withShiny = true } = {}): string[] {
  const marks: string[] = [];
  const shiny = withShiny ? shinyLabel(pokemon.shiny) : null;
  if (shiny) marks.push(shiny);
  if (pokemon.rarer) marks.push("Rarer");
  if (pokemon.specialBackground) marks.push("Special Background");
  if (pokemon.hemisphere) marks.push(pokemon.hemisphere === "northern" ? "Northern Hemisphere" : "Southern Hemisphere");
  return marks;
}

/** "Shiny", "Shiny · boosted odds", "Shiny · odds not announced", "No Shiny"; null when unknown. */
export function shinyLabel(shiny: Shiny | undefined): string | null {
  if (!shiny) return null;
  switch (shiny.availability) {
    case "available":
      if (shiny.odds === "boosted") return "Shiny · boosted odds";
      if (shiny.odds === "not-announced") return "Shiny · odds not announced";
      return "Shiny";
    case "unavailable":
      return "No Shiny";
    case "not-announced":
      return "Shiny not announced";
    case "unknown":
      return null;
  }
}

/** The Shiny mark every Pokémon in a list shares, so it can be said once; null otherwise. */
export function sharedShinyLabel(pokemon: readonly PokemonRef[]): string | null {
  const labels = new Set(pokemon.map((item) => shinyLabel(item.shiny)));
  const [only] = labels;
  return pokemon.length > 1 && labels.size === 1 && only ? only : null;
}

/** A window's own name: its label, else its id in words ("extended-spawns" → "Extended spawns"). */
export function windowName(window: TimeWindow): string | undefined {
  if (window.label) return window.label;
  if (!window.id) return undefined;
  const words = window.id.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** What a rotation entry offers: its Pokémon, leagues or label, in that order of preference. */
export function entryName(entry: RotationEntry): string | undefined {
  const pokemon = entry.pokemon?.map((item) => item.name).join(", ");
  const leagues = entry.leagues?.join(", ");
  return [pokemon, leagues, entry.label].find((part) => part !== undefined && part !== "");
}

/** "All at the same time" / "Not all at the same time" for pools and raid groups. */
export function simultaneousLabel(simultaneous: boolean | undefined): string | null {
  if (simultaneous === undefined) return null;
  return simultaneous ? "All available at the same time" : "Not all available at the same time";
}
