/** Indexes derived from the week files at build time (spec §4). Never kept by hand. */
import type { Week } from "./schema/index.ts";

/** The newest published week (by id = startsOn), or null when none is published yet. */
export function latestPublished(weeks: readonly Week[]): Week | null {
  return weeks.filter((week) => week.contentStatus === "published").reduce<Week | null>((latest, week) => (latest && latest.id >= week.id ? latest : week), null);
}
