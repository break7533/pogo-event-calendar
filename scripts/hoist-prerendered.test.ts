// @vitest-environment node
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hoistPrerendered } from "./hoist-prerendered.ts";

let clientDir: string;

async function put(relative: string, content: string) {
  const file = path.join(clientDir, relative);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}

async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
    .sort();
}

beforeEach(async () => {
  clientDir = await mkdtemp(path.join(tmpdir(), "hoist-"));
});

afterEach(async () => {
  await rm(clientDir, { recursive: true, force: true });
});

describe("hoistPrerendered", () => {
  it("moves pages out of the basename folder and keeps the SPA fallback as 404.html", async () => {
    await put("index.html", "fallback");
    await put("assets/app.js", "js");
    await put("pogo-event-calendar/index.html", "home");
    await put("pogo-event-calendar/weeks/2026-12-13/index.html", "week");

    await hoistPrerendered(clientDir, "/pogo-event-calendar/");

    expect(await listFiles(clientDir)).toEqual([
      "404.html",
      "assets/app.js",
      "index.html",
      "weeks/2026-12-13/index.html",
    ]);
    expect(await readFile(path.join(clientDir, "index.html"), "utf8")).toBe("home");
    expect(await readFile(path.join(clientDir, "404.html"), "utf8")).toBe("fallback");
  });

  it("does nothing when there is no basename", async () => {
    await put("index.html", "home");

    await hoistPrerendered(clientDir, "/");

    expect(await listFiles(clientDir)).toEqual(["index.html"]);
  });

  it("does nothing when nothing was prerendered under the basename", async () => {
    await put("index.html", "fallback");

    await hoistPrerendered(clientDir, "/pogo-event-calendar/");

    expect(await listFiles(clientDir)).toEqual(["index.html"]);
  });

  it("refuses to overwrite an existing file", async () => {
    await put("assets/app.js", "js");
    await put("pogo-event-calendar/assets/app.js", "clash");

    await expect(hoistPrerendered(clientDir, "/pogo-event-calendar/")).rejects.toThrow();
  });
});
