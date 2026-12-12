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
  news: { id: string }[];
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

const seasonsDir = path.resolve("content/seasons");
/** Season files in content/seasons/ (none until the first season is reviewed and added). */
export const SEASON_COUNT = (() => {
  try {
    return readdirSync(seasonsDir).filter((name) => name.endsWith(".json")).length;
  } catch {
    return 0;
  }
})();
/** The h1 of /season: the "not recorded" state while no season file exists. */
export const SEASON_TITLE: string | RegExp = SEASON_COUNT === 0 ? "Season not yet recorded" : /.+/;

const seasonIds = (() => {
  try {
    return readdirSync(seasonsDir)
      .filter((name) => name.endsWith(".json"))
      .map((name) => (JSON.parse(readFileSync(path.join(seasonsDir, name), "utf8")) as { id: string }).id);
  } catch {
    return [];
  }
})();

/** Every page the build must prerender, as paths under the base ("" = home). */
export const ROUTES: string[] = ["", "events", "news", "season", ...PUBLISHED_IDS.map((id) => `weeks/${id}`), ...seasonIds.map((id) => `seasons/${id}`)];

/** React Router's data file for a route: "/" → "_.data", "/events" → "events.data". */
export const dataFile = (route: string) => (route === "" ? "_.data" : `${route}.data`);
