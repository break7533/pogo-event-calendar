/** Calendar date, `YYYY-MM-DD`: "2026-12-13". */
export type IsoDate = string;
/** Wall-clock date-time without offset, `YYYY-MM-DDTHH:MM`: "2026-12-13T14:00". */
export type LocalDateTime = string;
/** Calendar month, `YYYY-MM`: "2027-01". */
export type YearMonth = string;
/** Wall-clock time of day, `HH:MM` (00:00–23:59): "17:00". */
export type TimeOfDay = string;

/**
 * A moment as the source states it (spec §8). Never converted when stored.
 * - `local`: the same wall-clock time for every player, in their own zone (most events).
 * - `zoned`: one global instant, stated in an IANA zone ("13:00 PT").
 * - `date` / `month`: only the day or month is known.
 * - `unknown`: not announced.
 */
export type TimePoint =
  | { kind: "local"; at: LocalDateTime }
  | { kind: "zoned"; at: LocalDateTime; zone: string }
  | { kind: "date"; on: IsoDate }
  | { kind: "month"; month: YearMonth }
  | { kind: "unknown" };

export type TimePointKind = TimePoint["kind"];

/** Hours that repeat every day of a window. `to` ≤ `from` runs past midnight. */
export type DailyHours = { from: TimeOfDay; to: TimeOfDay };

/** Spec §8 `Window`, renamed because `Window` is the DOM global. */
export type TimeWindow = {
  id?: string;
  label?: string;
  start: TimePoint;
  end: TimePoint;
  daily?: DailyHours;
};

/** Milliseconds since the Unix epoch. */
export type Instant = number;

/** Half-open span of instants: `start` ≤ t < `end`. */
export type InstantSpan = { start: Instant; end: Instant };
