// Season proposals (S3, spec §9): reads the latest published week and content/seasons/, and for
// every detected season with no file writes <out>/<id>.json (the season file), <out>/<id>.md
// (the PR body) and a line "<id>\t<name>" in <out>/new.tsv. Opening the PRs is left to
// .github/workflows/season.yml. Exit code 0 even when nothing is new.
//   --root <dir>   repository root (default: current directory)
//   --out <dir>    output directory (required)
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { buildSeasonFile, detectSeasons, proposalBody } from "../src/ci/season.ts";
import { readSeasons, readWeeks } from "../src/content/load.server.ts";
import { latestPublished } from "../src/content/weeks.ts";

const { values } = parseArgs({ options: { root: { type: "string", default: "." }, out: { type: "string" } } });
if (!values.out) throw new Error("Missing --out");
const root = path.resolve(values.root);
const out = path.resolve(values.out);

const week = latestPublished(await readWeeks(path.join(root, "content/weeks")));
const known = new Set((await readSeasons(path.join(root, "content/seasons"))).map((season) => season.id));
await mkdir(out, { recursive: true });

const fresh: string[] = [];
if (!week) {
  console.log("No published week yet: nothing to propose.");
} else {
  for (const { season, status } of detectSeasons(week, known)) {
    console.log(`${season.id}: ${status}`);
    if (status === "known") continue;
    const file = buildSeasonFile(season, week);
    await writeFile(path.join(out, `${season.id}.json`), `${JSON.stringify(file, null, 2)}\n`);
    await writeFile(path.join(out, `${season.id}.md`), `${proposalBody(file, season, week)}\n`);
    fresh.push(`${season.id}\t${season.name}`);
  }
}
await writeFile(path.join(out, "new.tsv"), fresh.length ? `${fresh.join("\n")}\n` : "");
console.log(`New seasons: ${fresh.length}.`);
