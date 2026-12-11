// What the build renders on "/": the newest published week in content/weeks/ (read as plain
// JSON so the browser tests do not depend on the content's code).
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

type WeekFile = {
  id: string;
  title: string;
  contentStatus: string;
  startsOn: string;
  endsOn: string;
  featuredEventIds: string[];
  rotations: { title: string }[];
};

const dir = path.resolve("content/weeks");
const weeks: WeekFile[] = readdirSync(dir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
  .map((entry) => JSON.parse(readFileSync(path.join(dir, entry.name), "utf8")) as WeekFile)
  .filter((week) => week.contentStatus === "published")
  .sort((a, b) => a.id.localeCompare(b.id));

export const latestWeek: WeekFile | undefined = weeks.at(-1);
/** Ids of every published week, oldest first. */
export const PUBLISHED_IDS = weeks.map((week) => week.id);
/** The h1 of "/": the latest week's title, or the empty state. */
export const HOME_TITLE = latestWeek?.title ?? "No briefing yet";
/** Days from startsOn to endsOn, both included (8 for a Sunday-to-Sunday week). */
export const PERIOD_DAYS = latestWeek
  ? Math.round((Date.parse(latestWeek.endsOn) - Date.parse(latestWeek.startsOn)) / 86_400_000) + 1
  : 0;
