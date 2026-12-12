// Builds the PR report: guard verdict, validation, link check and week previews (spec §10).
// Runs in CI from the PR's base checkout (trusted code) and reads the PR head as data only,
// so a PR cannot change the code that judges it.
//   --base <dir> --head <dir>          checkouts of the PR base and head
//   --base-sha <sha> --head-sha <sha>  commits to diff (head checkout needs both)
//   --out <file>                       full report (job summary)
//   --comment <file>                   written only when the PR touches content/ (sticky comment)
//   --label <file>                     guard verdict: weekly-auto | manual
//   --skip-links                       do not fetch source URLs or the Leek Duck events list
// Env PR_BODY: the PR description, for the research log check (data only, never run).
// Env HEAD_REF: the PR's head branch; DECISION_FILE: where to write the auto-merge decision (S2).
// Exit code 1 when a source link is broken (404/410). Validation failures are reported by the
// Checks job and do not change this exit code.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { guardVerdict, parseNameStatus } from "../src/ci/guard.ts";
import { checkLinks, type LinkResult } from "../src/ci/links.ts";
import { decideMerge, hasReviewLine } from "../src/ci/automerge.ts";
import { renderReport, type WeekSection } from "../src/ci/report.ts";
import { fetchLeekDuckEvents, leekDuckIssues, type LeekDuckItem } from "../src/ci/leekduck.ts";
import { researchLogIssues, researchVersionOf } from "../src/ci/research-log.ts";
import { SeasonSchema, WeekSchema, type Week } from "../src/content/schema/index.ts";
import { compareWithBase, validateContent, type ContentFile, type Issue } from "../src/content/validate/index.ts";

const { values } = parseArgs({
  options: {
    base: { type: "string" },
    head: { type: "string" },
    "base-sha": { type: "string" },
    "head-sha": { type: "string" },
    out: { type: "string" },
    comment: { type: "string" },
    label: { type: "string" },
    "skip-links": { type: "boolean", default: false },
  },
});
for (const name of ["base", "head", "base-sha", "head-sha", "out", "label"] as const) {
  if (!values[name]) throw new Error(`Missing --${name}`);
}
const baseDir = path.resolve(values.base as string);
const headDir = path.resolve(values.head as string);

const jsonIssues: Issue[] = [];
async function readContent(root: string, subdir: string): Promise<ContentFile[]> {
  const dir = path.join(root, "content", subdir);
  const names = await readdir(dir).then((entries) => entries.filter((name) => name.endsWith(".json")).sort(), () => []);
  const files: ContentFile[] = [];
  for (const name of names) {
    const file = `content/${subdir}/${name}`;
    try {
      files.push({ file, data: JSON.parse(await readFile(path.join(dir, name), "utf8")) });
    } catch (error) {
      if (root === headDir) jsonIssues.push({ level: "error", rule: "json", file, message: `Not valid JSON: ${(error as Error).message}` });
    }
  }
  return files;
}

const diff = execFileSync("git", ["-C", headDir, "diff", "--name-status", "--no-renames", `${values["base-sha"]}...${values["head-sha"]}`], { encoding: "utf8" });

/** The file as each of the PR's commits touching it wrote it, oldest first (unparseable ones skipped). */
function* versionsOf(file: string): Generator<unknown> {
  let commits: string[];
  try {
    commits = execFileSync("git", ["-C", headDir, "log", "--reverse", "--format=%H", `${values["base-sha"]}..${values["head-sha"]}`, "--", file], { encoding: "utf8" })
      .split("\n")
      .filter(Boolean);
  } catch {
    return;
  }
  for (const commit of commits) {
    try {
      yield JSON.parse(execFileSync("git", ["-C", headDir, "show", `${commit}:${file}`], { encoding: "utf8" }));
    } catch {
      // Deleted or not JSON at that commit.
    }
  }
}

/** The research version of the file: the first commit's version that has items, if any. */
const researchVersion = (file: string): unknown => researchVersionOf(versionsOf(file));
const changes = parseNameStatus(diff);
const verdict = guardVerdict(changes, (file) => existsSync(path.join(baseDir, file)));

const [headWeeks, headSeasons, baseWeeks, baseSeasons] = await Promise.all([
  readContent(headDir, "weeks"),
  readContent(headDir, "seasons"),
  readContent(baseDir, "weeks"),
  readContent(baseDir, "seasons"),
]);
const knownSeasonIds = baseSeasons.flatMap((file) => {
  const result = SeasonSchema.safeParse(file.data);
  return result.success ? [result.data.id] : [];
});
const promptVersion = await readFile(path.join(baseDir, "prompts", "VERSION"), "utf8").then((text) => text.trim(), () => undefined);
const issues = [
  ...jsonIssues,
  ...validateContent({ weeks: headWeeks, seasons: headSeasons, ...(promptVersion === undefined ? {} : { promptVersion }) }),
  ...compareWithBase(baseWeeks, headWeeks),
];

const parsedBaseWeeks = baseWeeks.flatMap((file) => {
  const result = WeekSchema.safeParse(file.data);
  return result.success ? [{ file: file.file, week: result.data }] : [];
});
const previousOf = (week: Week) =>
  parsedBaseWeeks.filter((entry) => entry.week.id < week.id).sort((a, b) => a.week.id.localeCompare(b.week.id)).at(-1);
const links = (urls: string[]): Promise<LinkResult[] | null> => (values["skip-links"] ? Promise.resolve(null) : checkLinks(urls));

const changedContent = changes.filter((change) => change.path.startsWith("content/"));
// C5: Leek Duck's events list, read once; null when skipped or unreadable (then "not checked").
const weekChanged = changedContent.some((change) => change.status !== "D" && change.path.startsWith("content/weeks/"));
const leekDuck: LeekDuckItem[] | null = weekChanged && !values["skip-links"] ? await fetchLeekDuckEvents() : null;
const leekDuckLines = (week: Week, file: string): Issue[] =>
  leekDuck
    ? leekDuckIssues(week, leekDuck, file)
    : [{ level: "warning", rule: "leekduck-unchecked", file, message: "Leek Duck's events list could not be read, so the week was not checked against it." }];
const weeks: WeekSection[] = [];
const otherFiles: string[] = [];
const otherLinks: { file: string; links: LinkResult[] }[] = [];
for (const change of changedContent) {
  const data = [...headWeeks, ...headSeasons].find((file) => file.file === change.path)?.data;
  if (change.status !== "D" && change.path.startsWith("content/weeks/") && data !== undefined) {
    const parsed = WeekSchema.safeParse(data);
    const week = parsed.success ? parsed.data : null;
    const previous = week ? previousOf(week) : undefined;
    weeks.push({
      file: change.path,
      week,
      issues: [
        ...issues.filter((issue) => issue.file === change.path),
        ...researchLogIssues(process.env.PR_BODY ?? "", data, change.path, researchVersion(change.path)),
        ...(week ? leekDuckLines(week, change.path) : []),
      ],
      links: week ? await links(week.sources.map((source) => source.url)) : null,
      ...(previous ? { previous } : {}),
      knownSeasonIds,
    });
    continue;
  }
  otherFiles.push(change.path);
  const season = change.path.startsWith("content/seasons/") ? SeasonSchema.safeParse(data) : null;
  if (season?.success) {
    const result = await links(season.data.sources.map((source) => source.url));
    if (result) otherLinks.push({ file: change.path, links: result });
  }
}
const otherIssues = issues.filter((issue) => otherFiles.includes(issue.file));

// S2: merge only a single, clean, reviewed week (src/ci/automerge.ts).
const onlyWeek = weeks.length === 1 ? weeks[0] : undefined;
const merge = decideMerge({
  verdict,
  branch: process.env.HEAD_REF ?? "",
  errors: onlyWeek ? onlyWeek.issues.filter((issue) => issue.level === "error").length : 1,
  researchLogWarnings: onlyWeek ? onlyWeek.issues.filter((issue) => issue.rule === "research-log").length : 0,
  brokenLinks: onlyWeek?.links ? onlyWeek.links.filter((link) => link.outcome === "broken").length : null,
  leekDuckMissing: onlyWeek && leekDuck ? onlyWeek.issues.filter((issue) => issue.rule === "leekduck-missing").length : null,
  reviewed: onlyWeek ? hasReviewLine(headWeeks.find((file) => file.file === onlyWeek.file)?.data) : false,
});
if (process.env.DECISION_FILE) {
  const weekId = onlyWeek ? path.basename(onlyWeek.file, ".json") : "";
  await writeFile(process.env.DECISION_FILE, `${JSON.stringify({ ...merge, weekId })}\n`);
}

const report = renderReport({ verdict, changes, weeks, otherIssues, otherLinks, headSha: values["head-sha"] as string, merge });
await writeFile(values.out as string, report);
await writeFile(values.label as string, `${verdict.label}\n`);
if (values.comment && changedContent.length > 0) await writeFile(values.comment, report);

const allLinks = [...weeks.flatMap((section) => section.links ?? []), ...otherLinks.flatMap((entry) => entry.links)];
const broken = allLinks.filter((link) => link.outcome === "broken");
console.log(`Guard: ${verdict.label}. ${verdict.reasons.join(" ")}`);
console.log(`Content files changed: ${changedContent.length}. Links checked: ${allLinks.length}, broken: ${broken.length}.`);
for (const link of broken) console.log(`Broken link: ${link.url} (${link.detail})`);
process.exitCode = broken.length > 0 ? 1 : 0;
