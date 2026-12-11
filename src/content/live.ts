/**
 * "Live" state of the latest week, relative to now (spec §4): computed on the client after mount
 * and never for older weeks. Pure: the viewer zone and `now` are arguments.
 */
import { hasPassed, todayIn, windowStatus, type Instant, type TimePoint, type TimeWindow } from "../lib/time/index.ts";
import type { Week } from "./schema/index.ts";

export type LiveStatus = "now" | "ended" | null;

export const LIVE_LABELS: Record<Exclude<LiveStatus, null>, string> = { now: "Happening now", ended: "Ended" };

/** Running now → "now"; over → "ended"; upcoming or between daily sessions → null. */
export function windowLiveStatus(window: TimeWindow, zone: string, now: Instant): LiveStatus {
  const status = windowStatus(window, zone, now);
  if (status === "active") return "now";
  if (status === "ended") return "ended";
  return null;
}

/** A timeline row: sessions are now/ended, "ends" rows are ended once past; starts get no label. */
export function rowLiveStatus(row: { kind: string; at: TimePoint; end?: TimePoint }, zone: string, now: Instant): LiveStatus {
  if (row.kind === "session" && row.end) return windowLiveStatus({ start: row.at, end: row.end }, zone, now);
  if (row.kind === "end") return hasPassed(row.at, zone, now) ? "ended" : null;
  return null;
}

export const deadlinePassed = (at: TimePoint, zone: string, now: Instant): boolean => hasPassed(at, zone, now) === true;

/** The week is over for this viewer: their date is after `endsOn`. */
export const isStale = (week: Pick<Week, "endsOn">, zone: string, now: Instant): boolean => todayIn(zone, now) > week.endsOn;
