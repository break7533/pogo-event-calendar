// Local run of the checks CI and auto-merge apply to a weekly PR (C5), so /weekly can fix
// everything before it opens the PR. Run: npm run check-week -- <week id> [options]
//   --log <file>     the research log (PR body text) for the research-log check
//   --base <ref>     compare with the published weeks at <ref> (default origin/main)
//   --skip-links     do not fetch source URLs or the Leek Duck events list
// Prints every issue for the week file, broken links, Leek Duck entries it misses, and the
// auto-merge decision CI would reach. Exit code 1 when anything but the review line blocks.
import { execFileSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { decideMerge, hasReviewLine } from "../src/ci/automerge.ts";
import { fetchLeekDuckEvents, leekDuckIssues, relevantItems } from "../src/ci/leekduck.ts";
import { checkLinks } from "../src/ci/links.ts";
import { researchLogIssues } from "../src/ci/research-log.ts";
import { WeekSchema } from "../src/content/schema/index.ts";
import { compareWithBase, validateContent, type ContentFile, type Issue } from "../src/content/validate/index.ts";

const { values, positionals } = parseArgs({
  options: { log: { type: "string" }, base: { type: "string", default: "origin/main" }, "skip-links": { type: "boolean", default: false } },
  allowPositionals: true,
});
const weekId = positionals[0]?.replace(/^.*\//, "").replace(/\.json$/, "");
if (!weekId) {
  console.error("Usage: npm run check-week -- <week id> [--log <file>] [--base <ref>] [--skip-links]");
  process.exit(2);
}

const root = path.resolve(import.meta.dirname, "..");
const file = `content/weeks/${weekId}.json`;
async function readDir(dir: string): Promise<ContentFile[]> {
  const names = (await readdir(path.join(root, dir))).filter((name) => name.endsWith(".json")).sort();
  return Promise.all(names.map(async (name) => ({ file: `${dir}/${name}`, data: JSON.parse(await readFile(path.join(root, dir, name), "utf8")) })));
}
const weeks = await readDir("content/weeks");
const seasons = await readDir("content/seasons");
const data = weeks.find((entry) => entry.file === file)?.data;
if (data === undefined) {
  console.error(`No ${file}.`);
  process.exit(2);
}

function baseWeeks(ref: string): ContentFile[] {
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
  try {
    const listed = git("ls-tree", "-r", "--name-only", ref, "--", "content/weeks").split("\n").filter((name) => name.endsWith(".json"));
    return listed.map((name) => ({ file: name, data: JSON.parse(git("show", `${ref}:${name}`)) }));
  } catch {
    console.log(`(could not read ${ref}; skipping the comparison with published weeks)`);
    return [];
  }
}

const promptVersion = await readFile(path.join(root, "prompts", "VERSION"), "utf8").then((text) => text.trim(), () => undefined);
const issues: Issue[] = [
  ...validateContent({ weeks, seasons, ...(promptVersion === undefined ? {} : { promptVersion }) }),
  ...compareWithBase(baseWeeks(values.base as string), weeks),
].filter((issue) => issue.file === file);
if (values.log) issues.push(...researchLogIssues(await readFile(values.log, "utf8"), data, file));

const parsed = WeekSchema.safeParse(data);
const week = parsed.success ? parsed.data : null;
let brokenLinks: number | null = null;
let leekDuckMissing: number | null = null;
if (week && !values["skip-links"]) {
  const links = await checkLinks(week.sources.map((source) => source.url));
  const broken = links.filter((link) => link.outcome === "broken");
  brokenLinks = broken.length;
  for (const link of broken) issues.push({ level: "warning", rule: "broken-link", file, message: `${link.url}: ${link.detail}` });
  for (const link of links.filter((entry) => entry.outcome === "warning")) console.log(`link warning: ${link.url} (${link.detail})`);
  const list = await fetchLeekDuckEvents();
  if (list) {
    const missing = leekDuckIssues(week, list, file);
    leekDuckMissing = missing.length;
    issues.push(...missing);
    console.log(`Leek Duck: ${relevantItems(week, list).length} entries for this week and its news window, ${missing.length} missing.`);
  } else {
    console.log("Leek Duck: the events list could not be read.");
  }
}

for (const issue of issues) {
  console.log(`${issue.level === "error" ? "error  " : "warning"} ${issue.path ?? ""}\n        [${issue.rule}] ${issue.message}`);
}
const errors = issues.filter((issue) => issue.level === "error").length;
const decision = decideMerge({
  verdict: { label: "weekly-auto", reasons: [] },
  branch: `week/${weekId}`,
  errors,
  researchLogWarnings: issues.filter((issue) => issue.rule === "research-log").length,
  brokenLinks,
  leekDuckMissing,
  reviewed: hasReviewLine(data),
});
console.log(`\n${file}: ${errors} error(s), ${issues.length - errors} warning(s).`);
console.log(decision.merge ? "Auto-merge: would merge." : `Auto-merge: blocked by ${decision.blockers.join(", ")}.`);
process.exitCode = decision.blockers.some((blocker) => !blocker.startsWith("review line")) ? 1 : 0;
