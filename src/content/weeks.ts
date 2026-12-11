/** Indexes derived from the week files at build time (spec §4). Never kept by hand. */
import { compareWeeks } from "./identity.ts";
import type { Week } from "./schema/index.ts";

/** Published weeks, oldest first. */
export function publishedWeeks(weeks: readonly Week[]): Week[] {
  return weeks.filter((week) => week.contentStatus === "published").sort((a, b) => a.id.localeCompare(b.id));
}

/** The newest published week (by id = startsOn), or null when none is published yet. */
export function latestPublished(weeks: readonly Week[]): Week | null {
  return publishedWeeks(weeks).at(-1) ?? null;
}

/** A neighbouring week, enough for a ‹ prev / next › link. */
export type WeekRef = { id: string; startsOn: string; endsOn: string; title: string; latest: boolean };

/** What a week page needs besides the week itself. */
export type WeekView = {
  week: Week;
  previous: WeekRef | null;
  next: WeekRef | null;
  /** The newest published week: only it gets live labels and the stale notice. */
  isLatest: boolean;
  /** Events and news not in the previous week's file (spec §8 identity); empty for the first week. */
  newIds: string[];
};

const ref = (week: Week, latest: boolean): WeekRef => ({ id: week.id, startsOn: week.startsOn, endsOn: week.endsOn, title: week.title, latest });

/** The view of one published week (the latest when `id` is omitted); null if there is none. */
export function weekView(weeks: readonly Week[], id?: string): WeekView | null {
  const published = publishedWeeks(weeks);
  const index = id === undefined ? published.length - 1 : published.findIndex((week) => week.id === id);
  const week = published[index];
  if (!week) return null;
  const last = published.length - 1;
  const previous = published[index - 1];
  const next = published[index + 1];
  const comparison = previous ? compareWeeks(previous, week) : null;
  const newIds = comparison ? [...comparison.events.current, ...comparison.news.current].filter((match) => match.status === "new").map((match) => match.id) : [];
  return {
    week,
    previous: previous ? ref(previous, false) : null,
    next: next ? ref(next, index + 1 === last) : null,
    isLatest: index === last,
    newIds,
  };
}
