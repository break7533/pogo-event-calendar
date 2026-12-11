// Compares research runs of the same week. Run:
//   npm run score -- --known tests/fixtures/probe/known-items-2026-12-06.json run1.json run2.json …
// Prints a Markdown table (errors, warnings, counts, official sources, known items found).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { renderScores, scoreWeek, type KnownItem } from "../src/ci/score.ts";

const { values, positionals } = parseArgs({ options: { known: { type: "string" } }, allowPositionals: true });
if (!values.known || positionals.length === 0) {
  console.error("Usage: npm run score -- --known <known-items.json> <week.json> [more.json …]");
  process.exit(2);
}
const known = (JSON.parse(await readFile(values.known, "utf8")) as { items: KnownItem[] }).items;
const rows = [];
for (const file of positionals) {
  rows.push({ name: path.basename(file, ".json"), score: scoreWeek(JSON.parse(await readFile(file, "utf8")), known) });
}
console.log(renderScores(rows));
