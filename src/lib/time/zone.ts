/** IANA time zone math on top of Intl. The only module that knows about real zones. */
import { civilToEpochMs, MS_PER_DAY, type CivilDateTime } from "./civil.ts";
import type { Instant } from "./types.ts";

// Region names ("America/Los_Angeles", "Etc/GMT+12", "UTC"). Rejects offsets like "+01:00",
// which Intl accepts but the content model does not.
const IANA_NAME_RE = /^[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+)*$/;

const partFormatters = new Map<string, Intl.DateTimeFormat>();
const nameFormatters = new Map<string, Intl.DateTimeFormat>();

function partFormatter(zone: string): Intl.DateTimeFormat {
  let formatter = partFormatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    partFormatters.set(zone, formatter);
  }
  return formatter;
}

export function isValidTimeZone(zone: string): boolean {
  if (!IANA_NAME_RE.test(zone)) return false;
  try {
    partFormatter(zone);
    return true;
  } catch {
    return false;
  }
}

export function requireTimeZone(zone: string): string {
  if (!isValidTimeZone(zone)) throw new RangeError(`Invalid IANA time zone: "${zone}"`);
  return zone;
}

function wallClockAt(instant: Instant, zone: string): CivilDateTime & { second: number } {
  const parts = partFormatter(requireTimeZone(zone)).formatToParts(new Date(instant));
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour") % 24,
    minute: get("minute"),
    second: get("second"),
  };
}

/** Wall-clock date-time in `zone` at `instant`. */
export function instantToCivil(instant: Instant, zone: string): CivilDateTime {
  const { year, month, day, hour, minute } = wallClockAt(instant, zone);
  return { year, month, day, hour, minute };
}

/** UTC offset of `zone` at `instant`, in milliseconds (east of UTC is positive). */
export function zoneOffsetMs(zone: string, instant: Instant): number {
  const whole = Math.floor(instant / 1000) * 1000;
  const wall = wallClockAt(whole, zone);
  return civilToEpochMs(wall) + wall.second * 1000 - whole;
}

/**
 * Instant of a wall-clock time in `zone`. Daylight-saving edges follow Temporal's "compatible"
 * rule: a time skipped by a spring-forward gap moves forward by the gap; a time repeated by a
 * fall-back overlap takes the earlier instant.
 */
export function civilToInstant(value: CivilDateTime, zone: string): Instant {
  const wall = civilToEpochMs(value);
  // Offsets a day either side cover any single transition near `wall`.
  const offsetBefore = zoneOffsetMs(zone, wall - MS_PER_DAY);
  const offsetAfter = zoneOffsetMs(zone, wall + MS_PER_DAY);

  const matches: Instant[] = [];
  for (const offset of new Set([offsetBefore, offsetAfter])) {
    const instant = wall - offset;
    if (zoneOffsetMs(zone, instant) === offset) matches.push(instant);
  }
  // No match = the time falls in a gap: keep the pre-transition offset, which lands after the gap.
  return matches.length > 0 ? Math.min(...matches) : wall - offsetBefore;
}

/**
 * Short zone label at `instant`, from Intl's en-US names: "PST", "PDT", "GMT", "GMT+1",
 * "GMT+5:30", "UTC". "GMT+0" is shortened to "GMT".
 */
export function zoneAbbreviation(zone: string, instant: Instant): string {
  let formatter = nameFormatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", { timeZone: requireTimeZone(zone), timeZoneName: "short" });
    nameFormatters.set(zone, formatter);
  }
  const name = formatter.formatToParts(new Date(instant)).find((part) => part.type === "timeZoneName")?.value;
  if (!name) return zone;
  return name === "GMT+0" ? "GMT" : name;
}
