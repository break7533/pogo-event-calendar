import { index, route, type RouteConfig } from "@react-router/dev/routes";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const jsonFiles = (dir: string) => {
  try {
    return readdirSync(dir)
      .filter((name) => name.endsWith(".json"))
      .map((name) => path.join(dir, name));
  } catch {
    return [];
  }
};

// With `ssr: false`, every route that has a loader must have at least one prerendered page, so
// the detail routes exist only when their content does (a new file needs no code change).
const hasPublishedWeek = jsonFiles(path.resolve("content/weeks")).some(
  (file) => (JSON.parse(readFileSync(file, "utf8")) as { contentStatus?: string }).contentStatus === "published",
);
const hasSeason = jsonFiles(path.resolve("content/seasons")).length > 0;

export default [
  index("routes/home.tsx"),
  route("events", "routes/events.tsx"),
  route("news", "routes/news.tsx"),
  route("season", "routes/season.tsx"),
  ...(hasPublishedWeek ? [route("weeks/:weekId", "routes/week.tsx")] : []),
  ...(hasSeason ? [route("seasons/:seasonId", "routes/season-detail.tsx")] : []),
] satisfies RouteConfig;
