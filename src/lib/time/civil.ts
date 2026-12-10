/**
 * Calendar math on wall-clock values. No time zones here: every value is a plain
 * civil date or time, and all arithmetic goes through UTC so the machine zone never leaks in.
 */
import type { IsoDate, LocalDateTime, TimeOfDay, YearMonth } from "./types.ts";

export type CivilDate = { year: number; month: number; day: number };
export type CivilTime = { hour: number; minute: number };
export type CivilDateTime = CivilDate & CivilTime;

export const MS_PER_MINUTE = 60_000;
export const MS_PER_DAY = 86_400_000;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})$/;
const DATE_TIME_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/;

const pad = (value: number, width = 2) => String(value).padStart(width, "0");

/** Milliseconds of a civil date-time read as if it were UTC. For arithmetic and ordering only. */
export function civilToEpochMs({ year, month, day, hour = 0, minute = 0 }: CivilDate & Partial<CivilTime>): number {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, 0, 0);
  return date.getTime();
}

/** Inverse of {@link civilToEpochMs}. */
export function epochMsToCivil(ms: number): CivilDateTime {
  const date = new Date(ms);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
  };
}

export function daysInMonth(year: number, month: number): number {
  // Day 0 of the next month is the last day of this one.
  return epochMsToCivil(civilToEpochMs({ year, month: month + 1, day: 0 })).day;
}

export function parseIsoDate(value: string): CivilDate | null {
  const match = DATE_RE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function parseYearMonth(value: string): { year: number; month: number } | null {
  const match = MONTH_RE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

export function parseTimeOfDay(value: string): CivilTime | null {
  const match = TIME_RE.exec(value);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

export function parseLocalDateTime(value: string): CivilDateTime | null {
  const match = DATE_TIME_RE.exec(value);
  if (!match) return null;
  const date = parseIsoDate(match[1] ?? "");
  const time = parseTimeOfDay(match[2] ?? "");
  return date && time ? { ...date, ...time } : null;
}

function required<T>(parsed: T | null, what: string, value: string): T {
  if (parsed === null) throw new RangeError(`Invalid ${what}: "${value}"`);
  return parsed;
}

export const requireIsoDate = (value: IsoDate) => required(parseIsoDate(value), "date (YYYY-MM-DD)", value);
export const requireYearMonth = (value: YearMonth) => required(parseYearMonth(value), "month (YYYY-MM)", value);
export const requireTimeOfDay = (value: TimeOfDay) => required(parseTimeOfDay(value), "time (HH:MM)", value);
export const requireLocalDateTime = (value: LocalDateTime) =>
  required(parseLocalDateTime(value), "date-time (YYYY-MM-DDTHH:MM)", value);

export const toIsoDate = ({ year, month, day }: CivilDate): IsoDate => `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
export const toLocalDateTime = (value: CivilDateTime): LocalDateTime =>
  `${toIsoDate(value)}T${pad(value.hour)}:${pad(value.minute)}`;

export function addDays(date: IsoDate, days: number): IsoDate {
  return toIsoDate(epochMsToCivil(civilToEpochMs(requireIsoDate(date)) + days * MS_PER_DAY));
}

/** First day of the month after `month`: "2026-12" → "2027-01-01". */
export function firstDayOfNextMonth(month: YearMonth): IsoDate {
  const { year, month: m } = requireYearMonth(month);
  return toIsoDate({ year: m === 12 ? year + 1 : year, month: m === 12 ? 1 : m + 1, day: 1 });
}

/** Last day of `month`: "2028-02" → "2028-02-29". */
export function lastDayOfMonth(month: YearMonth): IsoDate {
  const { year, month: m } = requireYearMonth(month);
  return toIsoDate({ year, month: m, day: daysInMonth(year, m) });
}

/** 0 = Sunday … 6 = Saturday. */
export function dayOfWeek(date: IsoDate): number {
  return new Date(civilToEpochMs(requireIsoDate(date))).getUTCDay();
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((civilToEpochMs(requireIsoDate(to)) - civilToEpochMs(requireIsoDate(from))) / MS_PER_DAY);
}

/** Every date from `from` to `to`, both included. Empty if `to` is before `from`. */
export function eachDay(from: IsoDate, to: IsoDate): IsoDate[] {
  const count = daysBetween(from, to);
  return Array.from({ length: Math.max(0, count + 1) }, (_, index) => addDays(from, index));
}
