/**
 * Leek Duck completeness check (C5). Leek Duck's events list (leekduck.com/events/) is the most
 * complete calendar there is, so every entry the week should cover is looked up in the week file:
 * entries active in the period (events, rotation pools) and entries starting after it up to
 * NEWS_END (news), GO Tours at any distance. An entry with no matching item is a warning, unless
 * validationSummary.warnings explains it ("Leek Duck: left out <title>: <reason>").
 * The page is data: it is parsed with regexes, never run. Matching is by date overlap plus names.
 */
import type { Issue } from "../content/validate/index.ts";
import { titleOverlap, titleTokens } from "../content/identity.ts";
import type { Week } from "../content/schema/index.ts";
import { addDays, type TimePoint } from "../lib/time/index.ts";

export const LEEK_DUCK_EVENTS_URL = "https://leekduck.com/events/";

export type LeekDuckItem = {
  /** data-event-occurrence-id, unique per entry. */
  id: string;
  /** data-event-type: "community-day", "raid-battles", "go-battle-league", … */
  type: string;
  title: string;
  /** "2026-12-12T14:00:00" or with an offset; null when the list shows no start. */
  start: string | null;
  end: string | null;
  url: string;
};

/** Days after the period end that news covers (prompts/weekly-task.md, NEWS_END). */
export const NEWS_DAYS = 35;
/** Types the check never asks for: the season itself is in season.detected. */
const IGNORED_TYPES = new Set(["season"]);
const TOUR_TYPES = new Set(["pokémon-go-tour", "pokemon-go-tour", "go-fest", "pokémon-go-fest", "pokemon-go-fest"]);
const RAID_TYPES = new Set(["raid-battles", "max-battles"]);
const EXPLAINED_RE = /^Leek Duck: left out (.+?)(?::|$)/i;

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
const decode = (text: string) =>
  text
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (entity, code: string) => {
      if (code.startsWith("#x") || code.startsWith("#X")) return String.fromCodePoint(Number.parseInt(code.slice(2), 16));
      if (code.startsWith("#")) return String.fromCodePoint(Number.parseInt(code.slice(1), 10));
      return ENTITIES[code.toLowerCase()] ?? entity;
    })
    .trim();

const ENTRY_RE =
  /<span class="event-header-item-wrapper"([^>]*)>\s*<a class="event-item-link[^"]*" href="([^"]+)">[\s\S]*?<h2>([\s\S]*?)<\/h2>/g;
const ATTR_RE = /(data-[a-z-]+)="([^"]*)"/g;

/** Every entry of the events list, once each (the page repeats some under several headings). */
export function parseLeekDuckEvents(html: string): LeekDuckItem[] {
  const items = new Map<string, LeekDuckItem>();
  for (const match of html.matchAll(ENTRY_RE)) {
    const [, attrText = "", href = "", title = ""] = match;
    const attrs = new Map([...attrText.matchAll(ATTR_RE)].map((attr) => [attr[1] ?? "", attr[2] ?? ""]));
    const id = attrs.get("data-event-occurrence-id") || href;
    if (items.has(id)) continue;
    items.set(id, {
      id,
      type: attrs.get("data-event-type") ?? "",
      // GO Battle League entries end in " | <season name>"; the season is not part of the name.
      title: decode(title).replace(/\s+\|\s+[^|]+$/, ""),
      start: attrs.get("data-event-start-date-check") || null,
      end: attrs.get("data-event-end-date") || null,
      url: new URL(href, LEEK_DUCK_EVENTS_URL).toString(),
    });
  }
  return [...items.values()];
}

type Span = { from: string; to: string };

/** A point's civil day(s); months span the month, unknown is open. */
function days(point: TimePoint, edge: "start" | "end"): string {
  switch (point.kind) {
    case "local":
    case "zoned":
      return point.at.slice(0, 10);
    case "date":
      return point.on;
    case "month":
      return edge === "start" ? `${point.month}-01` : `${point.month}-31`;
    case "unknown":
      return edge === "start" ? "0000-01-01" : "9999-12-31";
  }
}

const span = (window: { start: TimePoint; end: TimePoint }): Span => ({ from: days(window.start, "start"), to: days(window.end, "end") });
const overlaps = (a: Span, b: Span) => a.from <= b.to && b.from <= a.to;

/** Every word of `name` (stop words aside) appears in `text`. */
function namesAll(text: string, name: string): boolean {
  const words = titleTokens(text);
  const named = titleTokens(name);
  return named.size > 0 && [...named].every((word) => words.has(word));
}

type Candidate = { span: Span; title: string; text: string; names: string[]; raid: boolean };

function candidates(week: Week): Candidate[] {
  const events = week.events.map((event) => ({
    span: span(event.window),
    title: event.title,
    text: [event.title, event.summary, ...(event.windows ?? []).map((window) => window.label ?? "")].join(" "),
    names: [],
    raid: false,
  }));
  const news = week.news.map((item) => ({
    span: span(item.occurs),
    title: item.title,
    text: [item.title, item.summary ?? "", ...item.points, ...(item.pokemon ?? []).map((pokemon) => pokemon.name)].join(" "),
    names: (item.pokemon ?? []).map((pokemon) => pokemon.name),
    raid: false,
  }));
  const pools = week.rotations.flatMap((rotation) =>
    rotation.entries.map((entry) => ({
      span: span(entry.window),
      title: entry.label ?? rotation.title,
      text: [rotation.title, entry.label ?? "", entry.note ?? "", ...(entry.leagues ?? []), ...(entry.pokemon ?? []).map((pokemon) => pokemon.name)].join(" "),
      names: [...(entry.pokemon ?? []).map((pokemon) => pokemon.name), ...(entry.leagues ?? [])],
      raid: rotation.kind === "raid" || rotation.kind === "max-battle",
    })),
  );
  return [...events, ...news, ...pools];
}

function covers(candidate: Candidate, item: LeekDuckItem, itemSpan: Span): boolean {
  if (!overlaps(candidate.span, itemSpan)) return false;
  // League rotations all share words ("Great League: Mega Edition"): same start day, every league named.
  if (item.type === "go-battle-league") return candidate.span.from === itemSpan.from && namesAll(candidate.text, item.title);
  if (namesAll(candidate.text, item.title) || namesAll(item.title, candidate.title) || titleOverlap(item.title, candidate.title) >= 0.5) return true;
  if (candidate.names.some((name) => namesAll(item.title, name))) return true;
  // A raid entry that names no boss ("Pokémon Champions Celebration 5-star Raid Battles"): any raid
  // pool starting the same day.
  return RAID_TYPES.has(item.type) && candidate.raid && candidate.span.from === itemSpan.from;
}

/** The entries the week should cover: active in the period, or starting up to NEWS_END (tours at any distance). */
export function relevantItems(week: Pick<Week, "startsOn" | "endsOn">, items: readonly LeekDuckItem[]): LeekDuckItem[] {
  const newsEnd = addDays(week.endsOn, NEWS_DAYS);
  return items.filter((item) => {
    if (IGNORED_TYPES.has(item.type)) return false;
    const from = item.start?.slice(0, 10) ?? item.end?.slice(0, 10) ?? null;
    const to = item.end?.slice(0, 10) ?? from;
    if (from === null || to === null) return false;
    if (to < week.startsOn) return false;
    return from <= newsEnd || TOUR_TYPES.has(item.type);
  });
}

/** One warning per relevant entry the week has no item for and does not explain. */
export function leekDuckIssues(week: Week, items: readonly LeekDuckItem[], file: string): Issue[] {
  const pool = candidates(week);
  const explained = week.validationSummary.warnings.flatMap((line) => {
    const match = EXPLAINED_RE.exec(line);
    return match?.[1] ? [match[1]] : [];
  });
  return relevantItems(week, items).flatMap((item): Issue[] => {
    const from = item.start?.slice(0, 10) ?? item.end?.slice(0, 10) ?? "";
    const itemSpan = { from, to: item.end?.slice(0, 10) ?? from };
    if (pool.some((candidate) => covers(candidate, item, itemSpan))) return [];
    if (explained.some((title) => namesAll(title, item.title) || namesAll(item.title, title))) return [];
    const when = itemSpan.from === itemSpan.to ? itemSpan.from : `${itemSpan.from} to ${itemSpan.to}`;
    return [
      {
        level: "warning",
        rule: "leekduck-missing",
        file,
        message: `Leek Duck lists "${item.title}" (${when}, ${item.url}), but the file has no item for it. Add it, or explain it in validationSummary.warnings as "Leek Duck: left out ${item.title}: <reason>".`,
      },
    ];
  });
}

/** Fetches and parses the list; null when it cannot be read (the check then reports "not checked"). */
export async function fetchLeekDuckEvents(fetchImpl: typeof fetch = fetch, timeoutMs = 20_000): Promise<LeekDuckItem[] | null> {
  try {
    const response = await fetchImpl(LEEK_DUCK_EVENTS_URL, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; link-check)", accept: "text/html" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return null;
    const items = parseLeekDuckEvents(await response.text());
    return items.length > 0 ? items : null;
  } catch {
    return null;
  }
}
