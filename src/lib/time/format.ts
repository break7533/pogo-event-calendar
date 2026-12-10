/**
 * Display text for dates and times. One fixed English format for every viewer (spec §7):
 * day-first, 24-hour — "Sun 13 Dec · 14:00–17:00". Built by hand, not with locale Intl output,
 * so prerendered HTML and the browser always agree. Only zoned points depend on the viewer zone.
 */
import { dayOfWeek, requireIsoDate, requireLocalDateTime, requireYearMonth, toLocalDateTime } from "./civil.ts";
import type { IsoDate, TimePoint, TimePointKind, TimeWindow, YearMonth } from "./types.ts";
import { civilToInstant, instantToCivil, zoneAbbreviation } from "./zone.ts";

const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const WEEKDAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** Between a date and its time or note: "Sun 13 Dec · 14:00". */
export const SEP = " · ";
/** En dash. Unspaced between simple values ("14:00–17:00"), spaced between phrases. */
export const DASH = "–";

export type DateStyle = {
  /** Default "short". */
  weekday?: "short" | "long" | "none";
  /** Default "short". */
  month?: "short" | "long";
  /** Show the year. Ranges across years always show it. Default false. */
  year?: boolean;
};

export type FormatOptions = DateStyle & {
  /** Viewer zone. Zoned points are converted into it; without it they show in their own zone. */
  zone?: string;
};

export type FormattedTime = {
  text: string;
  basis: TimePointKind;
  /** Value for `<time dateTime>`. Absent for unknown points. */
  dateTime?: string;
  /** Zoned points shown in another zone: the text in the source zone (for a tooltip). */
  original?: string;
};

export type FormattedWindow = { text: string; original?: string };

function weekdayName(date: IsoDate, style: DateStyle): string {
  const index = dayOfWeek(date);
  return (style.weekday === "long" ? WEEKDAYS_LONG : WEEKDAYS_SHORT)[index] ?? "";
}

function monthName(month: number, style: DateStyle): string {
  return (style.month === "long" ? MONTHS_LONG : MONTHS_SHORT)[month - 1] ?? "";
}

/** "Sun 13 Dec" · "Sunday 13 December 2026" · "13 Dec". */
export function formatDate(date: IsoDate, style: DateStyle = {}): string {
  const { year, month, day } = requireIsoDate(date);
  const parts = [String(day), monthName(month, style)];
  if (style.weekday !== "none") parts.unshift(weekdayName(date, style));
  if (style.year) parts.push(String(year));
  return parts.join(" ");
}

/** "January 2027". */
export function formatMonth(month: YearMonth): string {
  const { year, month: m } = requireYearMonth(month);
  return `${MONTHS_LONG[m - 1]} ${year}`;
}

/** What a bound shows once zones are applied. */
type Shown =
  | { kind: "datetime"; date: IsoDate; time: string; abbr?: string }
  | { kind: "date"; date: IsoDate }
  | { kind: "month"; month: YearMonth };

function show(point: TimePoint, viewerZone: string | undefined): Shown | null {
  switch (point.kind) {
    case "local":
      requireLocalDateTime(point.at);
      return { kind: "datetime", date: point.at.slice(0, 10), time: point.at.slice(11, 16) };
    case "zoned": {
      const instant = civilToInstant(requireLocalDateTime(point.at), point.zone);
      const zone = viewerZone ?? point.zone;
      const at = toLocalDateTime(instantToCivil(instant, zone));
      return { kind: "datetime", date: at.slice(0, 10), time: at.slice(11, 16), abbr: zoneAbbreviation(zone, instant) };
    }
    case "date":
      return { kind: "date", date: point.on };
    case "month":
      return { kind: "month", month: point.month };
    case "unknown":
      return null;
  }
}

const abbrSuffix = (shown: Shown) => (shown.kind === "datetime" && shown.abbr ? ` ${shown.abbr}` : "");
const yearOf = (shown: Shown) => Number((shown.kind === "month" ? shown.month : shown.date).slice(0, 4));

/** One bound on its own. `tba` adds "time TBA" / "date TBA" to dates and months. */
function single(shown: Shown, style: DateStyle, tba: boolean, withAbbr = true): string {
  switch (shown.kind) {
    case "datetime":
      return `${formatDate(shown.date, style)}${SEP}${shown.time}${withAbbr ? abbrSuffix(shown) : ""}`;
    case "date":
      return tba ? `${formatDate(shown.date, style)}${SEP}time TBA` : formatDate(shown.date, style);
    case "month":
      return tba ? `${formatMonth(shown.month)}${SEP}date TBA` : formatMonth(shown.month);
  }
}

/** "Mon 7 – Sun 13 Dec" · "7–13 Dec" · "Sun 29 Nov – Sun 6 Dec" · "Mon 28 Dec 2026 – Sun 3 Jan 2027". */
function dateRange(from: IsoDate, to: IsoDate, style: DateStyle): string {
  const a = requireIsoDate(from);
  const b = requireIsoDate(to);
  if (a.year !== b.year) return `${formatDate(from, { ...style, year: true })} ${DASH} ${formatDate(to, { ...style, year: true })}`;
  if (a.month !== b.month) return `${formatDate(from, { ...style, year: false })} ${DASH} ${formatDate(to, style)}`;
  if (style.weekday === "none") return `${a.day}${DASH}${formatDate(to, style)}`;
  return `${weekdayName(from, style)} ${a.day} ${DASH} ${formatDate(to, style)}`;
}

/** "January – February 2027" · "December 2026 – January 2027". */
function monthRange(from: YearMonth, to: YearMonth): string {
  const a = requireYearMonth(from);
  const b = requireYearMonth(to);
  if (a.year === b.year) return `${MONTHS_LONG[a.month - 1]} ${DASH} ${formatMonth(to)}`;
  return `${formatMonth(from)} ${DASH} ${formatMonth(to)}`;
}

function rangeText(a: Shown | null, b: Shown | null, style: DateStyle, tba: boolean): string {
  if (!a) return b ? `Until ${single(b, style, tba)}` : "Dates TBA";
  if (!b) return `From ${single(a, style, tba)}${SEP}end TBA`;

  const crossYear = yearOf(a) !== yearOf(b);
  const startStyle = { ...style, year: crossYear };
  const endStyle = crossYear ? { ...style, year: true } : style;

  if (a.kind === "datetime" && b.kind === "datetime") {
    if (a.date === b.date && a.abbr === b.abbr) {
      return `${formatDate(a.date, style)}${SEP}${a.time}${DASH}${b.time}${abbrSuffix(b)}`;
    }
    // One zone label at the end unless the two differ (e.g. across a DST change).
    const startText = single(a, startStyle, tba, a.abbr !== b.abbr);
    return `${startText} ${DASH} ${single(b, endStyle, tba)}`;
  }
  if (a.kind === "date" && b.kind === "date") {
    if (a.date === b.date) return single(a, style, tba);
    return `${dateRange(a.date, b.date, style)}${tba ? `${SEP}times TBA` : ""}`;
  }
  if (a.kind === "month" && b.kind === "month") {
    if (a.month === b.month) return single(a, style, tba);
    return `${monthRange(a.month, b.month)}${tba ? `${SEP}dates TBA` : ""}`;
  }
  return `${single(a, startStyle, tba)} ${DASH} ${single(b, endStyle, tba)}`;
}

const toDay = (shown: Shown | null): Shown | null =>
  shown?.kind === "datetime" ? { kind: "date", date: shown.date } : shown;

function windowText(window: TimeWindow, viewerZone: string | undefined, style: DateStyle): string {
  if (!window.daily) return rangeText(show(window.start, viewerZone), show(window.end, viewerZone), style, true);

  // Daily hours are stated in the window's own basis, so they are never converted.
  const start = show(window.start, undefined);
  const days = rangeText(toDay(start), toDay(show(window.end, undefined)), style, false);
  const abbr = start ? abbrSuffix(start) : "";
  return `${days}${SEP}daily ${window.daily.from}${DASH}${window.daily.to}${abbr}`;
}

/**
 * One point: "Sun 13 Dec · 14:00" (local) · "Thu 10 Dec · 21:00 GMT" (zoned, viewer in London)
 * · "Sat 19 Dec · time TBA" · "January 2027 · date TBA" · "TBA".
 */
export function formatTimePoint(point: TimePoint, options: FormatOptions = {}): FormattedTime {
  const shown = show(point, options.zone);
  if (!shown) return { text: "TBA", basis: point.kind };

  const text = single(shown, options, true);
  switch (point.kind) {
    case "zoned": {
      const instant = civilToInstant(requireLocalDateTime(point.at), point.zone);
      const dateTime = new Date(instant).toISOString();
      if (!options.zone || options.zone === point.zone) return { text, basis: "zoned", dateTime };
      const source = show(point, undefined);
      return { text, basis: "zoned", dateTime, ...(source ? { original: single(source, options, true) } : {}) };
    }
    case "local":
      return { text, basis: "local", dateTime: point.at };
    case "date":
      return { text, basis: "date", dateTime: point.on };
    case "month":
      return { text, basis: "month", dateTime: point.month };
    case "unknown":
      return { text, basis: "unknown" };
  }
}

/**
 * A window: "Sun 13 Dec · 14:00–17:00" · "Sat 12 Dec · 14:00 – Sun 13 Dec · 17:00"
 * · "Mon 7 – Sun 13 Dec · daily 17:00–21:00" · "Until Mon 14 Dec · 20:00" · "Dates TBA".
 */
export function formatWindow(window: TimeWindow, options: FormatOptions = {}): FormattedWindow {
  const text = windowText(window, options.zone, options);
  const converted =
    !window.daily &&
    options.zone !== undefined &&
    [window.start, window.end].some((point) => point.kind === "zoned" && point.zone !== options.zone);
  return converted ? { text, original: windowText(window, undefined, options) } : { text };
}

/**
 * A briefing period (both ends are dates): "Sunday 13 – Sunday 20 December 2026";
 * compact: "13–20 Dec".
 */
export function formatPeriod(startsOn: IsoDate, endsOn: IsoDate, { compact = false } = {}): string {
  const style: DateStyle = compact
    ? { weekday: "none", month: "short", year: false }
    : { weekday: "long", month: "long", year: true };
  return dateRange(startsOn, endsOn, style);
}
