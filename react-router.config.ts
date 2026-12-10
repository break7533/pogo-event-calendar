import type { Config } from "@react-router/dev/config";
import path from "node:path";
import { hoistPrerendered } from "./scripts/hoist-prerendered.ts";

export default {
  appDirectory: "src/app",
  // Static hosting on GitHub Pages: no runtime server, every route prerendered at build.
  ssr: false,
  prerender: true,
  basename: "/pogo-event-calendar/",
  async buildEnd({ reactRouterConfig }) {
    await hoistPrerendered(
      path.join(reactRouterConfig.buildDirectory, "client"),
      reactRouterConfig.basename,
    );
  },
} satisfies Config;
