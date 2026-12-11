import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("events", "routes/events.tsx"),
  route("news", "routes/news.tsx"),
  route("season", "routes/season.tsx"),
  route("weeks/:weekId", "routes/week.tsx"),
] satisfies RouteConfig;
