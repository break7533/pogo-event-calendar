/**
 * Cross-week identity (spec §8). The model never sees last week's file, so the same event can
 * arrive with a different id. Items are matched by id first, then by identityKey: same category,
 * same start date (or month), and title-token overlap (Jaccard) of at least 0.6.
 */
import type { TimePoint } from "../lib/time/index.ts";
import type { Event, NewsItem, Week } from "./schema/index.ts";

export const TITLE_OVERLAP = 0.6;

const STOP_WORDS = new Set(["the", "a", "an", "and", "of", "in", "on", "at", "for", "to", "with", "pokemon", "go"]);

/** Lowercase, accent-free title words without stop words. */
export function titleTokens(title: string): Set<string> {
  const words = title
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 0 && !STOP_WORDS.has(word));
  return new Set(words);
}

export function titleOverlap(a: string, b: string): number {
  const left = titleTokens(a);
  const right = titleTokens(b);
  if (left.size === 0 && right.size === 0) return 1;
  const shared = [...left].filter((word) => right.has(word)).length;
  return shared / (left.size + right.size - shared);
}

function startKey(point: TimePoint): string {
  switch (point.kind) {
    case "local":
    case "zoned":
      return point.at.slice(0, 10);
    case "date":
      return point.on;
    case "month":
      return point.month;
    case "unknown":
      return "unknown";
  }
}

export type Identifiable = { id: string; title: string; category: string; start: TimePoint };

export const eventIdentity = (event: Event): Identifiable => ({
  id: event.id,
  title: event.title,
  category: event.category,
  start: event.window.start,
});

export const newsIdentity = (item: NewsItem): Identifiable => ({
  id: item.id,
  title: item.title,
  category: item.category ?? "other",
  start: item.occurs.start,
});

/** "category|start|tokens", for display and debugging; matching uses {@link sameItem}. */
export function identityKey(item: Identifiable): string {
  return `${item.category}|${startKey(item.start)}|${[...titleTokens(item.title)].sort().join("-")}`;
}

export function sameItem(a: Identifiable, b: Identifiable): boolean {
  if (a.id === b.id) return true;
  return a.category === b.category && startKey(a.start) === startKey(b.start) && titleOverlap(a.title, b.title) >= TITLE_OVERLAP;
}

export type Match = { id: string; status: "new" | "continuing"; previousId?: string; matchedBy?: "id" | "identity" };

export type WeekComparison = {
  current: Match[];
  /** Previous-week items with no match this week. */
  missing: string[];
};

/** Matches this week's items against the previous week's, ids first, then identity. */
export function compareItems(previous: Identifiable[], current: Identifiable[]): WeekComparison {
  const unmatched = new Map(previous.map((item) => [item.id, item]));
  const result: Match[] = [];
  for (const item of current) {
    if (unmatched.has(item.id)) {
      unmatched.delete(item.id);
      result.push({ id: item.id, status: "continuing", previousId: item.id, matchedBy: "id" });
    }
  }
  for (const item of current) {
    if (result.some((match) => match.id === item.id)) continue;
    const found = [...unmatched.values()].find((candidate) => sameItem(candidate, item));
    if (found) {
      unmatched.delete(found.id);
      result.push({ id: item.id, status: "continuing", previousId: found.id, matchedBy: "identity" });
    } else {
      result.push({ id: item.id, status: "new" });
    }
  }
  const order = new Map(current.map((item, index) => [item.id, index]));
  result.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return { current: result, missing: [...unmatched.keys()] };
}

export function compareWeeks(previous: Week, current: Week): { events: WeekComparison; news: WeekComparison } {
  return {
    events: compareItems(previous.events.map(eventIdentity), current.events.map(eventIdentity)),
    news: compareItems(previous.news.map(newsIdentity), current.news.map(newsIdentity)),
  };
}

/** Every word of `name` (stop words aside) appears in `title`. */
const namesAll = (title: string, name: string) => {
  const words = titleTokens(title);
  const named = titleTokens(name);
  return named.size > 0 && [...named].every((word) => words.has(word));
};

/**
 * Where last week's news item went when it is no longer news this week: an event with its id,
 * or one starting the same day whose title it names, or a rotation pool starting that day whose
 * Pokémon or leagues it names ("Ho-Oh in Five-Star Raid Battles" → the five-star rotation).
 * Null when it is gone. Used by the PR report, so moved items are not flagged as omitted.
 */
export function newsMovedTo(item: NewsItem, week: Week): string | null {
  const day = startKey(item.occurs.start);
  const event =
    week.events.find((candidate) => candidate.id === item.id) ??
    week.events.find((candidate) => startKey(candidate.window.start) === day && (namesAll(item.title, candidate.title) || titleOverlap(item.title, candidate.title) >= TITLE_OVERLAP));
  if (event) return `event "${event.title}"`;
  for (const rotation of week.rotations) {
    for (const entry of rotation.entries) {
      if (startKey(entry.window.start) !== day) continue;
      const names = [...(entry.pokemon ?? []).map((pokemon) => pokemon.name), ...(entry.leagues ?? [])];
      if (names.some((name) => namesAll(item.title, name))) return `rotation "${rotation.title}"`;
    }
  }
  return null;
}
