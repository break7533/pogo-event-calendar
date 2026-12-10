import { mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";

async function exists(target: string): Promise<boolean> {
  return stat(target).then(
    () => true,
    () => false,
  );
}

async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)));
}

/**
 * GitHub Pages serves the build output at `/<basename>/`, but React Router writes
 * prerendered pages to `<clientDir>/<basename>/`. Move them up one level so the
 * output root maps to the site root. The SPA fallback (`index.html`) becomes
 * `404.html`, which GitHub Pages serves for unknown paths. Never overwrites a file.
 */
export async function hoistPrerendered(clientDir: string, basename: string): Promise<void> {
  const segment = basename.replace(/^\/+|\/+$/g, "");
  if (segment === "") return;

  const nested = path.join(clientDir, segment);
  if (!(await exists(nested))) return;

  const fallback = path.join(clientDir, "index.html");
  if (await exists(fallback)) {
    await rename(fallback, path.join(clientDir, "404.html"));
  }

  const files = await listFiles(nested);
  const clashes: string[] = [];
  for (const file of files) {
    if (await exists(path.join(clientDir, file))) clashes.push(file);
  }
  if (clashes.length > 0) {
    throw new Error(`hoistPrerendered: would overwrite ${clashes.join(", ")} in ${clientDir}`);
  }

  for (const file of files) {
    const target = path.join(clientDir, file);
    await mkdir(path.dirname(target), { recursive: true });
    await rename(path.join(nested, file), target);
  }
  await rm(nested, { recursive: true });
}
