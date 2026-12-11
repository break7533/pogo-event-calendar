import type { Config } from "@react-router/dev/config";
import path from "node:path";
import { hoistPrerendered } from "./scripts/hoist-prerendered.ts";
import { readSeasons, readWeeks } from "./src/content/load.server.ts";
import { publishedWeeks } from "./src/content/weeks.ts";

export default {
  appDirectory: "src/app",
  // Static hosting on GitHub Pages: no runtime server, every route prerendered at build.
  ssr: false,
  // Static routes plus one page per published week and per season (W7 adds the rest).
  async prerender({ getStaticPaths }) {
    const weeks = publishedWeeks(await readWeeks());
    const seasons = await readSeasons();
    return [...getStaticPaths(), ...weeks.map((week) => `/weeks/${week.id}`), ...seasons.map((season) => `/seasons/${season.id}`)];
  },
  basename: "/pogo-event-calendar/",
  async buildEnd({ reactRouterConfig }) {
    await hoistPrerendered(
      path.join(reactRouterConfig.buildDirectory, "client"),
      reactRouterConfig.basename,
    );
  },
} satisfies Config;
