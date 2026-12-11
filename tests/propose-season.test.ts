// @vitest-environment node
// scripts/propose-season.ts on a throwaway copy of the repo's content (S3 "done when").
import { execFile } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const run = promisify(execFile);
const repo = path.resolve(import.meta.dirname, "..");
let root = "";

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "seasons-"));
  await mkdir(path.join(root, "content/weeks"), { recursive: true });
  await copyFile(path.join(repo, "content/weeks/2026-12-06.json"), path.join(root, "content/weeks/2026-12-06.json"));
});
afterEach(() => rm(root, { recursive: true, force: true }));

const propose = async () => {
  const out = path.join(root, "out");
  await run(process.execPath, [path.join(repo, "scripts/propose-season.ts"), "--root", root, "--out", out]);
  return { out, tsv: await readFile(path.join(out, "new.tsv"), "utf8") };
};

describe("propose-season", () => {
  it("proposes a season that has no file, with its PR body", async () => {
    const { out, tsv } = await propose();
    expect(tsv).toBe("daydream-destinations\tDaydream Destinations\n");
    const file = JSON.parse(await readFile(path.join(out, "daydream-destinations.json"), "utf8")) as { id: string; theme?: unknown };
    expect(file.id).toBe("daydream-destinations");
    expect(file.theme).toBeDefined();
    expect(await readFile(path.join(out, "daydream-destinations.md"), "utf8")).toContain("Season proposal: Daydream Destinations");
  });

  it("ignores a known season", async () => {
    const first = await propose();
    await mkdir(path.join(root, "content/seasons"), { recursive: true });
    await copyFile(path.join(first.out, "daydream-destinations.json"), path.join(root, "content/seasons/daydream-destinations.json"));
    await rm(first.out, { recursive: true });
    expect((await propose()).tsv).toBe("");
  });

  it("does nothing without a published week", async () => {
    await writeFile(path.join(root, "content/weeks/2026-12-06.json"), JSON.stringify({ ...JSON.parse(await readFile(path.join(repo, "content/weeks/2026-12-06.json"), "utf8")), contentStatus: "fixture" }));
    expect((await propose()).tsv).toBe("");
  });
});
