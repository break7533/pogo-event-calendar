/** Turns TimePoints into instants for a given viewer zone. */
import { addDays, firstDayOfNextMonth, requireIsoDate, requireLocalDateTime, requireYearMonth } from "./civil.ts";
import type { Instant, InstantSpan, IsoDate, TimePoint, TimeWindow } from "./types.ts";
import { civilToInstant } from "./zone.ts";

function startOfDay(date: IsoDate, zone: string): Instant {
  return civilToInstant({ ...requireIsoDate(date), hour: 0, minute: 0 }, zone);
}

/**
 * The span a point covers for a viewer in `viewerZone`:
 * - `local`: that wall-clock time in the viewer's zone (zero-length span).
 * - `zoned`: that wall-clock time in the point's own zone, the same for everyone.
 * - `date` / `month`: the whole day / month, viewer-local midnight to midnight.
 * - `unknown`: `null`.
 */
export function resolvePoint(point: TimePoint, viewerZone: string): InstantSpan | null {
  switch (point.kind) {
    case "local": {
      const instant = civilToInstant(requireLocalDateTime(point.at), viewerZone);
      return { start: instant, end: instant };
    }
    case "zoned": {
      const instant = civilToInstant(requireLocalDateTime(point.at), point.zone);
      return { start: instant, end: instant };
    }
    case "date":
      return { start: startOfDay(point.on, viewerZone), end: startOfDay(addDays(point.on, 1), viewerZone) };
    case "month":
      requireYearMonth(point.month);
      return {
        start: startOfDay(`${point.month}-01`, viewerZone),
        end: startOfDay(firstDayOfNextMonth(point.month), viewerZone),
      };
    case "unknown":
      return null;
  }
}

/** Earliest instant a point can mean: the start of a day or month. `null` if unknown. */
export const startEdge = (point: TimePoint, viewerZone: string): Instant | null =>
  resolvePoint(point, viewerZone)?.start ?? null;

/** Exclusive end of a point: the end of a day or month. `null` if unknown. */
export const endEdge = (point: TimePoint, viewerZone: string): Instant | null =>
  resolvePoint(point, viewerZone)?.end ?? null;

export type ResolvedWindow = { start: Instant | null; end: Instant | null };

/**
 * A window as `[start, end)` for a viewer: the start edge of `start` and the end edge of `end`,
 * so a window ending on date "2026-12-13" includes all of that day. `null` = not announced.
 */
export function resolveWindow(window: TimeWindow, viewerZone: string): ResolvedWindow {
  return { start: startEdge(window.start, viewerZone), end: endEdge(window.end, viewerZone) };
}

/** Orders two points by start edge for a viewer. `null` if either is unknown. */
export function compareTimePoints(a: TimePoint, b: TimePoint, viewerZone: string): number | null {
  const left = startEdge(a, viewerZone);
  const right = startEdge(b, viewerZone);
  return left === null || right === null ? null : left - right;
}

// Fixed-offset zones at the ends of the world's UTC offsets: UTC−12 and UTC+14 (POSIX signs are inverted).
const EXTREME_ZONES = ["Etc/GMT+12", "Etc/GMT-14"] as const;

/**
 * Whether a window never ends before it starts, for any viewer zone. `null` if a bound is unknown.
 * Two local bounds keep their order in every zone; two zoned bounds are zone-independent; a mix
 * shifts monotonically with the viewer's offset, so the two extreme offsets are the worst cases.
 */
export function isWindowOrdered(window: TimeWindow): boolean | null {
  if (window.start.kind === "unknown" || window.end.kind === "unknown") return null;
  return EXTREME_ZONES.every((zone) => {
    const { start, end } = resolveWindow(window, zone);
    return start !== null && end !== null && start <= end;
  });
}
