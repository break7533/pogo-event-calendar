/**
 * "At a glance" (spec §5, §6): one group per day of the period, Sunday to Sunday, with the
 * moments a player plans around. Derived from the week file, never stored.
 * - Event sessions: short windows and each day of `daily` hours ("14:00–17:00").
 * - Multi-day events: a "starts" row and an "ends" row on the days they fall in the period.
 *   An event that runs through the whole period has no rows (it is listed elsewhere).
 * - Rotations: a "new" row when a pool starts in the period.
 * Deadlines are listed in the aside only, so they do not show twice.
 * `zone` is the viewer zone; without it (prerender) zoned times show in their own zone.
 */
import { getCategory, type CategoryId } from "./categories.ts";
import { windowName } from "./labels.ts";
import type { Rotation, RotationEntry, Week } from "./schema/index.ts";
import {
  civilToInstant,
  dailySessions,
  eachDay,
  formatTimePoint,
  instantToCivil,
  parseLocalDateTime,
  toLocalDateTime,
  zoneAbbreviation,
  DASH,
  type IsoDate,
  type TimePoint,
  type TimeWindow,
} from "../lib/time/index.ts";

export type TimelineRow = {
  key: string;
  /** The event or rotation the row belongs to. */
  source: string;
  /** session (has an end), start or end of a multi-day event, or a new rotation pool. */
  kind: "session" | "start" | "end" | "pool";
  /** The row's moment as stored (a session's start, or the start/end itself), for live status. */
  at: TimePoint;
  /** A session's end. */
  end?: TimePoint;
  /** "14:00–17:00", "10:00", "13:00 PST"; null when only the day is known. */
  time: string | null;
  /** `<time dateTime>` value of the start, when it has a time. */
  dateTime?: string;
  /** The time in its source zone, when it was converted to the viewer's zone. */
  original?: string;
  title: string;
  /** "starts", "ends", "new", or the window's own label. */
  note?: string;
  /** Category label for events, rotation title for pools. */
  tag: string;
  category?: CategoryId;
};

export type TimelineDay = { date: IsoDate; rows: TimelineRow[] };

const DAY_MS = 86_400_000;

type Civil = { date: IsoDate; time: string | null; instant?: number; abbr?: string; dateTime?: string; original?: string };

/** A point as the viewer sees it: date, wall-clock time and, for zoned points, the zone label. */
function civil(point: TimePoint, zone: string | undefined): Civil | null {
  switch (point.kind) {
    case "local": {
      const parsed = parseLocalDateTime(point.at);
      return parsed ? { date: point.at.slice(0, 10), time: point.at.slice(11, 16), instant: civilToInstant(parsed, "Etc/UTC"), dateTime: point.at } : null;
    }
    case "zoned": {
      const parsed = parseLocalDateTime(point.at);
      if (!parsed) return null;
      const instant = civilToInstant(parsed, point.zone);
      const shownZone = zone ?? point.zone;
      const at = toLocalDateTime(instantToCivil(instant, shownZone));
      const converted = shownZone !== point.zone;
      return {
        date: at.slice(0, 10),
        time: at.slice(11, 16),
        instant,
        abbr: zoneAbbreviation(shownZone, instant),
        dateTime: new Date(instant).toISOString(),
        ...(converted ? { original: formatTimePoint(point).text } : {}),
      };
    }
    case "date":
      return { date: point.on, time: null };
    case "month":
    case "unknown":
      return null;
  }
}

const withAbbr = (time: string, point: Civil) => (point.abbr ? `${time} ${point.abbr}` : time);

function timeFields(start: Civil, end?: Civil): Pick<TimelineRow, "time" | "dateTime" | "original"> {
  let time: string | null = null;
  if (start.time !== null) time = end?.time != null ? withAbbr(`${start.time}${DASH}${end.time}`, end) : withAbbr(start.time, start);
  const original = start.original && end?.original ? `${start.original} ${DASH} ${end.original}` : start.original;
  return { time, ...(start.dateTime ? { dateTime: start.dateTime } : {}), ...(original ? { original } : {}) };
}

/** Under a day long, so it reads as one session rather than a start and an end. */
function isSession(start: Civil, end: Civil): boolean {
  if (start.time === null || end.time === null) return false;
  if (start.date === end.date) return true;
  return start.instant !== undefined && end.instant !== undefined && end.instant - start.instant < DAY_MS;
}

function poolName(rotation: Rotation, entry: RotationEntry): string {
  const pokemon = entry.pokemon?.map((item) => item.name).join(", ");
  const leagues = entry.leagues?.join(", ");
  const parts = rotation.kind === "battle-league" ? [leagues, entry.label, pokemon] : [entry.label, pokemon, leagues];
  return parts.find((part) => part !== undefined && part !== "") ?? rotation.title;
}

export function buildTimeline(week: Week, zone?: string): TimelineDay[] {
  const days = new Map(eachDay(week.startsOn, week.endsOn).map((date) => [date, [] as TimelineRow[]]));
  const add = (date: IsoDate, row: TimelineRow) => days.get(date)?.push(row);

  for (const event of week.events) {
    const tag = getCategory(event.category).label;
    const base = { source: event.id, title: event.title, tag, category: event.category };
    const windows: TimeWindow[] = event.windows?.length ? event.windows : [event.window];
    windows.forEach((window, index) => {
      const key = `${event.id}:${window.id ?? index}`;
      const name = event.windows?.length ? windowName(window) : undefined;
      const label = name ? { note: name } : {};
      const sessions = dailySessions(window);
      if (sessions) {
        for (const session of sessions) {
          const start = civil(session.start, zone);
          const end = civil(session.end, zone);
          if (start && end) {
            add(start.date, { key: `${key}:${start.date}`, kind: "session", at: session.start, end: session.end, ...base, ...label, ...timeFields(start, end) });
          }
        }
        return;
      }
      const start = civil(window.start, zone);
      const end = civil(window.end, zone);
      if (start && end && isSession(start, end)) {
        add(start.date, { key, kind: "session", at: window.start, end: window.end, ...base, ...label, ...timeFields(start, end) });
        return;
      }
      const which = name ? `${name} ` : "";
      if (start) add(start.date, { key: `${key}:start`, kind: "start", at: window.start, ...base, note: `${which}${name ? "start" : "starts"}`, ...timeFields(start) });
      if (end) add(end.date, { key: `${key}:end`, kind: "end", at: window.end, ...base, note: `${which}${name ? "end" : "ends"}`, ...timeFields(end) });
    });
  }

  for (const rotation of week.rotations) {
    rotation.entries.forEach((entry, index) => {
      const start = civil(entry.window.start, zone);
      if (!start) return;
      add(start.date, { key: `${rotation.id}:${index}`, source: rotation.id, kind: "pool", at: entry.window.start, title: poolName(rotation, entry), note: "new", tag: rotation.title, ...timeFields(start) });
    });
  }

  return [...days].map(([date, rows]) => ({
    date,
    rows: rows.sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title, "en")),
  }));
}
