/**
 * The "Right now" panel of the latest week (W8): what runs now and what starts next, for one
 * viewer zone and `now`. Pure, computed on the client after mount. `keyDates` is what the panel
 * shows instead before mount, on older weeks and when nothing is left this week.
 */
import { getCategory } from "./categories.ts";
import type { Event, Week } from "./schema/index.ts";
import { buildTimeline } from "./timeline.ts";
import { endEdge, startEdge, todayIn, windowStatus, type Instant, type TimePoint, type TimeWindow } from "../lib/time/index.ts";

export type PanelItem =
  /** A session running now (featured hours, a Raid Hour, today's daily hours). */
  | { kind: "now"; key: string; title: string; note?: string; tag: string; window: TimeWindow }
  /** A multi-day event that is on, featured or ending this week. */
  | { kind: "running"; key: string; title: string; tag: string; ends: TimePoint }
  /** The next sessions, starts and new pools of the week. */
  | { kind: "next"; key: string; title: string; note?: string; tag: string; at: TimePoint; window?: TimeWindow }
  /** Fallback: a featured event and its dates. */
  | { kind: "key"; key: string; title: string; tag: string; window: TimeWindow };

const MAX_ITEMS = 4;
const MAX_CURRENT = 3;

const order = (point: TimePoint, zone: string, edge = startEdge) => edge(point, zone) ?? Number.POSITIVE_INFINITY;

/**
 * Up to four items: running sessions, then running events (featured first, then the ones ending
 * soonest), then what starts next, at least one when there is one. Empty once the week is over.
 */
export function rightNow(week: Week, zone: string, now: Instant): PanelItem[] {
  if (todayIn(zone, now) > week.endsOn) return [];
  const rows = buildTimeline(week, zone).flatMap((day) => day.rows);

  const sessions: PanelItem[] = rows
    .filter((row) => row.kind === "session" && row.end && windowStatus({ start: row.at, end: row.end }, zone, now) === "active")
    .map((row) => ({
      kind: "now",
      key: row.key,
      title: row.title,
      ...(row.note ? { note: row.note } : {}),
      tag: row.tag,
      window: { start: row.at, end: row.end ?? row.at },
    }));
  const inSession = new Set(rows.filter((row) => sessions.some((item) => item.key === row.key)).map((row) => row.source));

  const featured = week.featuredEventIds;
  const endsThisWeek = (event: Event) => {
    const end = endEdge(event.window.end, zone);
    const lastDay = endEdge({ kind: "date", on: week.endsOn }, zone);
    return end !== null && lastDay !== null && end <= lastDay;
  };
  const rank = (event: Event) => (featured.includes(event.id) ? featured.indexOf(event.id) : featured.length);
  const running: PanelItem[] = week.events
    .filter((event) => !inSession.has(event.id) && !event.window.daily && windowStatus(event.window, zone, now) === "active")
    .filter((event) => featured.includes(event.id) || endsThisWeek(event))
    .sort((a, b) => rank(a) - rank(b) || order(a.window.end, zone) - order(b.window.end, zone))
    .map((event) => ({ kind: "running", key: event.id, title: event.title, tag: getCategory(event.category).label, ends: event.window.end }));

  const current = [...sessions, ...running].slice(0, MAX_CURRENT);
  // One row per event or rotation, and none for what is in session now.
  const seen = new Set(inSession);
  const next: PanelItem[] = rows
    .filter((row) => row.kind !== "end" && (startEdge(row.at, zone) ?? Number.NEGATIVE_INFINITY) > now)
    .sort((a, b) => order(a.at, zone) - order(b.at, zone))
    .filter((row) => (seen.has(row.source) ? false : (seen.add(row.source), true)))
    .slice(0, MAX_ITEMS - current.length)
    .map((row) => ({
      kind: "next",
      key: row.key,
      title: row.title,
      ...(row.note ? { note: row.note } : {}),
      tag: row.tag,
      at: row.at,
      ...(row.kind === "session" && row.end ? { window: { start: row.at, end: row.end } } : {}),
    }));
  return [...current, ...next];
}

/** The featured events and their dates, in featured order; the first events by start without any. */
export function keyDates(week: Week): PanelItem[] {
  const byId = new Map(week.events.map((event) => [event.id, event]));
  const featured = week.featuredEventIds.flatMap((id) => byId.get(id) ?? []);
  const events = featured.length > 0 ? featured : [...week.events].sort((a, b) => order(a.window.start, "Etc/UTC") - order(b.window.start, "Etc/UTC"));
  return events
    .slice(0, MAX_ITEMS)
    .map((event) => ({ kind: "key", key: event.id, title: event.title, tag: getCategory(event.category).label, window: event.window }));
}
