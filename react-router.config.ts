import type { Config } from "@react-router/dev/config";
import path from "node:path";
import { hoistPrerendered } from "./scripts/hoist-prerendered.ts";
import { readWeeks } from "./src/content/load.server.ts";
import { publishedWeeks } from "./src/content/weeks.ts";

export default {
  appDirectory: "src/app",
  // Static hosting on GitHub Pages: no runtime server, every route prerendered at build.
  ssr: false,
  // Static routes plus one page per published week (W7 adds the rest).
  async prerender({ getStaticPaths }) {
    const weeks = publishedWeeks(await readWeeks());
    return [...getStaticPaths(), ...weeks.map((week) => `/weeks/${week.id}`)];
  },
  basename: "/pogo-event-calendar/",
  async buildEnd({ reactRouterConfig }) {
    await hoistPrerendered(
      path.join(reactRouterConfig.buildDirectory, "client"),
      reactRouterConfig.basename,
    );
  },
} satisfies Config;
