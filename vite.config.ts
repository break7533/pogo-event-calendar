import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";
import routerConfig from "./react-router.config.ts";
import { githubPagesPreview } from "./scripts/pages-preview.ts";

export default defineConfig({
  // Asset base must match the router basename (single source: react-router.config.ts).
  base: routerConfig.basename,
  // githubPagesPreview first: React Router's plugin adds its own preview middleware.
  plugins: [githubPagesPreview(), reactRouter()],
});
