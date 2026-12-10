import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";
import routerConfig from "./react-router.config.ts";

export default defineConfig({
  // Asset base must match the router basename (single source: react-router.config.ts).
  base: routerConfig.basename,
  plugins: [reactRouter()],
});
