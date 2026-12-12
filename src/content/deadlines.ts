/**
 * Deadlines for the This week aside (W8): grouped by urgency, with a countdown. Pure: the viewer
 * zone and `now` are arguments. Without a clock (prerender, older weeks) only "This week" and
 * "Later" exist, decided by the week's end date.
 */
import type { Deadline, Week } from "./schema/index.ts";
import { endEdge, startEdge, type Instant } from "../lib/time/index.ts";

export type DeadlineGroupKey = "soon" | "week" | "later" | "passed";
export type DeadlineGroup = { key: DeadlineGroupKey; label: string; deadlines: Deadline[] };

export const DEADLINE_GROUP_LABELS: Record<DeadlineGroupKey, string> = {
  soon: "Next 48 hours",
  week: "This week",
  later: "Later",
  passed: "Passed",
};

const HOUR = 3_600_000;
const SOON = 48 * HOUR;

/** Order: the deadline's moment in UTC; unknown dates last. */
const sortKey = (deadline: Deadline) => startEdge(deadline.at, "Etc/UTC") ?? Number.POSITIVE_INFINITY;

/** Soonest first, in non-empty groups: Next 48 hours, This week, Later, then Passed (live only). */
export function groupDeadlines(week: Pick<Week, "deadlines" | "endsOn">, clock: { zone: string; now: Instant } | null): DeadlineGroup[] {
  const zone = clock?.zone ?? "Etc/UTC";
  const weekEnd = endEdge({ kind: "date", on: week.endsOn }, zone) ?? Number.POSITIVE_INFINITY;
  const groups: Record<DeadlineGroupKey, Deadline[]> = { soon: [], week: [], later: [], passed: [] };
  for (const deadline of [...week.deadlines].sort((a, b) => sortKey(a) - sortKey(b))) {
    const at = endEdge(deadline.at, zone);
    if (clock && at !== null && clock.now >= at) groups.passed.push(deadline);
    else if (clock && at !== null && at - clock.now < SOON) groups.soon.push(deadline);
    else if (at !== null && at <= weekEnd) groups.week.push(deadline);
    else groups.later.push(deadline);
  }
  return (Object.keys(groups) as DeadlineGroupKey[])
    .filter((key) => groups[key].length > 0)
    .map((key) => ({ key, label: DEADLINE_GROUP_LABELS[key], deadlines: groups[key] }));
}

/** "in 40 min" · "in 5 h" · "in 3 days"; null when passed or unknown. */
export function countdown(deadline: Pick<Deadline, "at">, zone: string, now: Instant): string | null {
  const at = endEdge(deadline.at, zone);
  if (at === null || at <= now) return null;
  const left = at - now;
  if (left < HOUR) return `in ${Math.max(1, Math.floor(left / 60_000))} min`;
  if (left < SOON) return `in ${Math.floor(left / HOUR)} h`;
  const days = Math.floor(left / (24 * HOUR));
  return `in ${days} days`;
}
