/** Value checks for time fields, for the content schema (F4) and validator (F5). */
import { parseIsoDate, parseLocalDateTime, parseTimeOfDay, parseYearMonth } from "./civil.ts";
import type { DailyHours, TimePoint } from "./types.ts";
import { isValidTimeZone } from "./zone.ts";

export const isIsoDate = (value: string) => parseIsoDate(value) !== null;
export const isLocalDateTime = (value: string) => parseLocalDateTime(value) !== null;
export const isYearMonth = (value: string) => parseYearMonth(value) !== null;
export const isTimeOfDay = (value: string) => parseTimeOfDay(value) !== null;
export { isValidTimeZone };

/** Format and calendar check of every field of a point (real dates, valid IANA zone). */
export function isValidTimePoint(point: TimePoint): boolean {
  switch (point.kind) {
    case "local":
      return isLocalDateTime(point.at);
    case "zoned":
      return isLocalDateTime(point.at) && isValidTimeZone(point.zone);
    case "date":
      return isIsoDate(point.on);
    case "month":
      return isYearMonth(point.month);
    case "unknown":
      return true;
  }
}

/** Both times valid and different (equal hours would be ambiguous: nothing or 24 hours). */
export function isValidDailyHours(daily: DailyHours): boolean {
  return isTimeOfDay(daily.from) && isTimeOfDay(daily.to) && daily.from !== daily.to;
}
