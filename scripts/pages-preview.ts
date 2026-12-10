// Makes `vite preview` answer like GitHub Pages, so local and e2e runs match production:
//   /dir without a trailing slash, when dir/index.html exists → 301 to /dir/
//   a path with no file                                     → 404.html with status 404
// Without this, vite preview serves the home page for /dir, and React then hydrates the wrong
// HTML (the page renders twice).
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

const isFile = (file: string) => existsSync(file) && statSync(file).isFile();

export function githubPagesPreview(): Plugin {
  return {
    name: "github-pages-preview",
    configurePreviewServer(server) {
      // React Router sets the output folder per environment (build/client); the top-level
      // build.outDir stays Vite's default.
      const outDir = server.config.environments?.client?.build.outDir ?? server.config.build.outDir;
      const root = path.resolve(server.config.root, outDir);
      const base = server.config.base;
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? "/", "http://preview.local");
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        if (!url.pathname.startsWith(base)) return next();

        const relative = decodeURIComponent(url.pathname.slice(base.length));
        const target = path.join(root, relative);
        if (!target.startsWith(root)) return next();

        if (relative === "" || relative.endsWith("/")) {
          if (isFile(path.join(target, "index.html"))) return next();
        } else if (isFile(target)) {
          return next();
        } else if (isFile(path.join(target, "index.html"))) {
          res.statusCode = 301;
          res.setHeader("Location", `${url.pathname}/${url.search}`);
          return res.end();
        }

        const notFound = path.join(root, "404.html");
        if (!isFile(notFound)) return next();
        res.statusCode = 404;
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        return res.end(req.method === "HEAD" ? undefined : readFileSync(notFound));
      });
    },
  };
}
