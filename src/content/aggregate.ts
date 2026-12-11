/**
 * Events and News across every published week (spec §5, §8). Built at prerender. Duplicates are
 * merged by id, then by identityKey (same category, start and a similar title); the newest
 * week's copy wins. A news item that later became an event is shown as the event only.
 */
import type { CategoryId } from "./categories.ts";
import { eventIdentity, newsIdentity, sameItem, type Identifiable } from "./identity.ts";
import type { Event, NewsItem, Scope, Source, Verification, Week } from "./schema/index.ts";
import { publishedWeeks } from "./weeks.ts";
import { resolveWindow, startEdge, todayIn, windowStatus, civilToInstant, parseIsoDate, addDays, type Instant, type TimeWindow } from "../lib/time/index.ts";

/** One row of the Events calendar: an event, or dated news that has no event yet. */
export type CalendarEntry = {
  id: string;
  kind: "event" | "news";
  title: string;
  category: CategoryId | null;
  window: TimeWindow;
  status?: Event["status"];
  confirmation?: NewsItem["confirmation"];
  scope?: Scope;
  summary?: string;
  verification: Verification;
  /** The week whose copy is shown (its page has the full details). */
  weekId: string;
};

/** A news item as shown on /news, with the sources of the week it came from. */
export type NewsEntry = NewsItem & { weekId: string; sources: Source[] };

type Kept<T> = { identity: Identifiable; item: T; weekId: string };

/** Newest week first; keeps the first copy of each item. */
function merge<T>(weeks: readonly Week[], pick: (week: Week) => T[], identify: (item: T) => Identifiable, also: readonly Identifiable[] = []): Kept<T>[] {
  const kept: Kept<T>[] = [];
  for (const week of [...publishedWeeks(weeks)].reverse()) {
    for (const item of pick(week)) {
      const identity = identify(item);
      const seen = [...also, ...kept.map((entry) => entry.identity)].some((other) => sameItem(other, identity));
      if (!seen) kept.push({ identity, item, weekId: week.id });
    }
  }
  return kept;
}

const mergedEvents = (weeks: readonly Week[]) => merge(weeks, (week) => week.events, eventIdentity);

function mergedNews(weeks: readonly Week[]): Kept<NewsItem>[] {
  return merge(weeks, (week) => week.news, newsIdentity, mergedEvents(weeks).map((entry) => entry.identity));
}

/** Dated = the start has at least a day. Month-only or unknown starts are "pending". */
export const isDated = (item: NewsItem) =>
  item.confirmation === "confirmed-dated" && ["local", "zoned", "date"].includes(item.occurs.start.kind);

const byStart = (window: TimeWindow) => startEdge(window.start, "Etc/UTC") ?? Number.POSITIVE_INFINITY;

export function calendarEntries(weeks: readonly Week[]): CalendarEntry[] {
  const events: CalendarEntry[] = mergedEvents(weeks).map(({ item, weekId }) => ({
    id: item.id,
    kind: "event",
    title: item.title,
    category: item.category,
    window: item.window,
    status: item.status,
    scope: item.scope,
    summary: item.summary,
    verification: item.verification,
    weekId,
  }));
  const news: CalendarEntry[] = mergedNews(weeks)
    .filter(({ item }) => isDated(item))
    .map(({ item, weekId }) => ({
      id: item.id,
      kind: "news",
      title: item.title,
      category: item.category ?? null,
      window: item.occurs,
      confirmation: item.confirmation,
      ...(item.summary ? { summary: item.summary } : {}),
      verification: item.verification,
      weekId,
    }));
  return [...events, ...news].sort((a, b) => byStart(a.window) - byStart(b.window) || a.title.localeCompare(b.title, "en"));
}

export function newsEntries(weeks: readonly Week[]): NewsEntry[] {
  const sourcesOf = new Map(publishedWeeks(weeks).map((week) => [week.id, new Map(week.sources.map((source) => [source.id, source]))]));
  return mergedNews(weeks)
    .map(({ item, weekId }) => ({
      ...item,
      weekId,
      sources: item.sourceIds.flatMap((id) => {
        const source = sourcesOf.get(weekId)?.get(id);
        return source ? [source] : [];
      }),
    }))
    .sort((a, b) => byStart(a.occurs) - byStart(b.occurs) || a.title.localeCompare(b.title, "en"));
}

/** "2026-12" for grouping by month; "tba" when the start is unknown. */
export function monthOf(window: TimeWindow): string {
  const start = window.start;
  switch (start.kind) {
    case "local":
    case "zoned":
      return start.at.slice(0, 7);
    case "date":
      return start.on.slice(0, 7);
    case "month":
      return start.month;
    case "unknown":
      return "tba";
  }
}

export const RANGES = ["upcoming", "week", "30d", "all"] as const;
export type Range = (typeof RANGES)[number];
export const RANGE_LABELS: Record<Range, string> = { upcoming: "Upcoming", week: "Next 7 days", "30d": "Next 30 days", all: "All" };
export const DEFAULT_RANGE: Range = "upcoming";

export type CalendarFilter = { category: CategoryId | null; range: Range };

const midnight = (date: string, zone: string): Instant => {
  const day = parseIsoDate(date);
  return day ? civilToInstant({ ...day, hour: 0, minute: 0 }, zone) : Number.NaN;
};

/** Applies the category and range filters for a viewer at `now` (call after mount). */
export function filterEntries(entries: readonly CalendarEntry[], filter: CalendarFilter, zone: string, now: Instant): CalendarEntry[] {
  const today = todayIn(zone, now);
  const horizon = filter.range === "week" ? 7 : filter.range === "30d" ? 30 : null;
  const until = horizon === null ? null : midnight(addDays(today, horizon), zone);
  return entries.filter((entry) => {
    if (filter.category && entry.category !== filter.category) return false;
    if (filter.range === "all") return true;
    if (windowStatus(entry.window, zone, now) === "ended") return false;
    if (until === null) return true;
    const { start } = resolveWindow(entry.window, zone);
    return start === null || start < until;
  });
}
