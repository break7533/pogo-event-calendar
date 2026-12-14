/**
 * The latest week as it reads now (W9): what has ended leaves the top of the page.
 * - Featured: ended featured events leave (they fold under "Already over" in Other events); each
 *   free slot goes to the next event in the briefing's own ranking (Worth doing, then highlights),
 *   or else to the soonest upcoming global event.
 * - Highlights: an ended highlight is replaced by the next event in that same ranking (its title
 *   and summary); with nothing to promote it stays, marked ended, after the others.
 * - Worth doing: priorities whose items have all ended move after the others, marked ended.
 * Pure: the viewer zone and `now` are arguments; the page applies this only on the latest week,
 * after mount (spec §4).
 */
import { startEdge, type Instant } from "../lib/time/index.ts";
import { windowLiveStatus } from "./live.ts";
import type { Event, Week } from "./schema/index.ts";

type Clock = { zone: string; now: Instant };

const isEnded = (window: Event["window"], { zone, now }: Clock) => windowLiveStatus(window, zone, now) === "ended";

/** An event or rotation (all of its pools) that has ended for this viewer; unknown ids never have. */
export function itemEnded(week: Week, id: string, clock: Clock): boolean {
  const event = week.events.find((item) => item.id === id);
  if (event) return isEnded(event.window, clock);
  const rotation = week.rotations.find((item) => item.id === id);
  if (rotation) return rotation.entries.length > 0 && rotation.entries.every((entry) => isEnded(entry.window, clock));
  return false;
}

/** The featured events in the briefing's order (W3), ended or not. */
export function featuredEvents(week: Week): Event[] {
  const byId = new Map(week.events.map((event) => [event.id, event]));
  return week.featuredEventIds.flatMap((id) => byId.get(id) ?? []);
}

/** GO Passes have their own section and are never promoted. */
const promotable = (event: Event) => event.category !== "go-pass";

/**
 * Events that can take a free slot, best first: the events Worth doing names (by rank), then the
 * highlights' events (by rank), then global events that have not started yet (soonest first).
 * None of them has ended.
 */
export function promotionCandidates(week: Week, clock: Clock): Event[] {
  const byId = new Map(week.events.map((event) => [event.id, event]));
  const ranked = [
    ...[...week.priorities].sort((a, b) => a.rank - b.rank).flatMap((priority) => priority.refIds),
    ...[...week.highlights].sort((a, b) => a.rank - b.rank).map((highlight) => highlight.refId),
  ].flatMap((id) => byId.get(id) ?? []);
  const upcoming = week.events
    .filter((event) => event.scope === "global")
    .map((event) => ({ event, start: startEdge(event.window.start, clock.zone) }))
    .filter((entry): entry is { event: Event; start: Instant } => entry.start !== null && entry.start > clock.now)
    .sort((a, b) => a.start - b.start)
    .map((entry) => entry.event);
  const seen = new Set<string>();
  return [...ranked, ...upcoming].filter((event) => {
    if (seen.has(event.id) || !promotable(event) || isEnded(event.window, clock)) return false;
    seen.add(event.id);
    return true;
  });
}

/** Featured now: the briefing's featured events that have not ended, then promoted ones in the free slots. */
export function liveFeatured(week: Week, clock: Clock): Event[] {
  const editorial = featuredEvents(week);
  const kept = editorial.filter((event) => !isEnded(event.window, clock));
  const taken = new Set(editorial.map((event) => event.id));
  const promoted = promotionCandidates(week, clock)
    .filter((event) => !taken.has(event.id))
    .slice(0, editorial.length - kept.length);
  return [...kept, ...promoted];
}

export type LiveHighlight = Week["highlights"][number] & { promoted: boolean; ended: boolean };

/** Highlights now, renumbered: kept ones, promoted events in place of ended ones, unreplaced ended ones last. */
export function liveHighlights(week: Week, clock: Clock): LiveHighlight[] {
  const ranked = [...week.highlights].sort((a, b) => a.rank - b.rank);
  const kept = ranked.filter((highlight) => !itemEnded(week, highlight.refId, clock));
  const ended = ranked.filter((highlight) => itemEnded(week, highlight.refId, clock));
  const used = new Set(kept.map((highlight) => highlight.refId));
  const promoted = promotionCandidates(week, clock)
    .filter((event) => !used.has(event.id))
    .slice(0, ended.length);
  const rows = [
    ...kept.map((highlight) => ({ ...highlight, promoted: false, ended: false })),
    ...promoted.map((event) => ({ rank: 1 as const, title: event.title, text: event.summary, refId: event.id, promoted: true, ended: false })),
    // The best-ranked ended ones stay when there are not enough events to promote.
    ...ended.slice(0, ended.length - promoted.length).map((highlight) => ({ ...highlight, promoted: false, ended: true })),
  ];
  return rows.map((row, index) => ({ ...row, rank: (index + 1) as 1 | 2 | 3 }));
}

export type LivePriority = Week["priorities"][number] & { ended: boolean };

/** Worth doing now: priorities in rank order, those whose items have all ended moved last. */
export function livePriorities(week: Week, clock: Clock): LivePriority[] {
  const ranked = [...week.priorities].sort((a, b) => a.rank - b.rank);
  const done = (priority: Week["priorities"][number]) =>
    priority.refIds.length > 0 && priority.refIds.every((id) => itemEnded(week, id, clock));
  return [
    ...ranked.filter((priority) => !done(priority)).map((priority) => ({ ...priority, ended: false })),
    ...ranked.filter(done).map((priority) => ({ ...priority, ended: true })),
  ];
}
