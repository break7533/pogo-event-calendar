/**
 * Helpers relative to "now". All take `now` and the viewer zone as arguments; call them on the
 * client after mount (spec §4), never during prerender.
 */
import { toIsoDate } from "./civil.ts";
import { endEdge, resolvePoint, resolveWindow } from "./resolve.ts";
import { dailySessions } from "./sessions.ts";
import type { Instant, InstantSpan, IsoDate, TimePoint, TimeWindow } from "./types.ts";
import { instantToCivil, isValidTimeZone } from "./zone.ts";

/** The browser's (or machine's) IANA zone; "UTC" if it can't be determined. */
export function getViewerTimeZone(): string {
  try {
    const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
    return zone && isValidTimeZone(zone) ? zone : "UTC";
  } catch {
    return "UTC";
  }
}

/** The calendar date in `zone` at `now`. */
export function todayIn(zone: string, now: Instant): IsoDate {
  return toIsoDate(instantToCivil(now, zone));
}

/** Whether a point is over: its end edge (end of day for a date) is at or before `now`. */
export function hasPassed(point: TimePoint, viewerZone: string, now: Instant): boolean | null {
  const end = endEdge(point, viewerZone);
  return end === null ? null : now >= end;
}

export type WindowStatus = "upcoming" | "active" | "between" | "ended" | "unknown";

function sessionSpans(window: TimeWindow, viewerZone: string): InstantSpan[] | null {
  const sessions = dailySessions(window);
  if (!sessions) return null;
  return sessions.flatMap((session) => {
    const start = resolvePoint(session.start, viewerZone);
    const end = resolvePoint(session.end, viewerZone);
    return start && end ? [{ start: start.start, end: end.start }] : [];
  });
}

/**
 * Where `now` falls relative to a window, for a viewer.
 * - An unknown start counts as already started; an unknown end as still running.
 * - With `daily` hours, "between" = inside the window but outside today's session.
 */
export function windowStatus(window: TimeWindow, viewerZone: string, now: Instant): WindowStatus {
  const { start, end } = resolveWindow(window, viewerZone);
  if (start === null && end === null) return "unknown";
  if (start !== null && now < start) return "upcoming";
  if (end !== null && now >= end) return "ended";

  const sessions = sessionSpans(window, viewerZone);
  if (!sessions) return "active";
  if (sessions.some((session) => now >= session.start && now < session.end)) return "active";
  return sessions.some((session) => now < session.start) ? "between" : "ended";
}

/**
 * The running or next session of a window, or `null` if none is left.
 * Without `daily` hours the whole window is one session; it needs a known start and end.
 */
export function currentOrNextSession(window: TimeWindow, viewerZone: string, now: Instant): InstantSpan | null {
  const sessions = sessionSpans(window, viewerZone);
  if (sessions) return sessions.find((session) => now < session.end) ?? null;

  const { start, end } = resolveWindow(window, viewerZone);
  if (start === null || end === null || now >= end) return null;
  return { start, end };
}
