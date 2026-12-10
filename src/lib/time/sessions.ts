/** Daily recurring hours (`TimeWindow.daily`) expanded into one session per day. */
import { addDays, eachDay, lastDayOfMonth, requireTimeOfDay } from "./civil.ts";
import type { IsoDate, LocalDateTime, TimePoint, TimeWindow } from "./types.ts";

export type Session = { start: TimePoint; end: TimePoint };

function boundDate(point: TimePoint, edge: "start" | "end"): IsoDate | null {
  switch (point.kind) {
    case "local":
    case "zoned":
      return point.at.slice(0, 10);
    case "date":
      return point.on;
    case "month":
      return edge === "start" ? `${point.month}-01` : lastDayOfMonth(point.month);
    case "unknown":
      return null;
  }
}

/**
 * One session per day from the start date to the end date, both included.
 * - Sessions keep the window's basis: zoned in the start's zone if `start` is zoned, else local.
 * - An exact `start` / `end` in the same basis clips the first / last session; empty sessions are dropped.
 * - `to` ≤ `from` (e.g. 21:00–02:00) runs past midnight into the next day.
 * Returns `null` without `daily` hours or when a bound has no date.
 */
export function dailySessions(window: TimeWindow): Session[] | null {
  const { daily } = window;
  const firstDay = boundDate(window.start, "start");
  const lastDay = boundDate(window.end, "end");
  if (!daily || firstDay === null || lastDay === null) return null;
  requireTimeOfDay(daily.from);
  requireTimeOfDay(daily.to);

  const zone = window.start.kind === "zoned" ? window.start.zone : undefined;
  const toPoint = (at: LocalDateTime): TimePoint => (zone ? { kind: "zoned", at, zone } : { kind: "local", at });
  const clipFor = (point: TimePoint): LocalDateTime | undefined => {
    if (zone) return point.kind === "zoned" && point.zone === zone ? point.at : undefined;
    return point.kind === "local" ? point.at : undefined;
  };
  const lowerClip = clipFor(window.start);
  const upperClip = clipFor(window.end);
  const overnight = daily.to <= daily.from;

  const sessions: Session[] = [];
  for (const day of eachDay(firstDay, lastDay)) {
    let start: LocalDateTime = `${day}T${daily.from}`;
    let end: LocalDateTime = `${overnight ? addDays(day, 1) : day}T${daily.to}`;
    // Same-format LocalDateTime strings sort chronologically.
    if (lowerClip !== undefined && start < lowerClip) start = lowerClip;
    if (upperClip !== undefined && end > upperClip) end = upperClip;
    if (start < end) sessions.push({ start: toPoint(start), end: toPoint(end) });
  }
  return sessions;
}
