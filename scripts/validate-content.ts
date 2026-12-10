// Validates content/weeks/*.json and content/seasons/*.json. Run: npm run validate
//   --dir <path>   content root (default: content)
//   --base <ref>   also check that published weeks in <ref> (e.g. origin/main) were not edited
// Exit code 1 when there is at least one error. Warnings never fail.
import { execFileSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { compareWithBase, validateContent, type ContentFile, type Issue } from "../src/content/validate/index.ts";

const { values } = parseArgs({ options: { dir: { type: "string", default: "content" }, base: { type: "string" } } });
const repoRoot = path.resolve(import.meta.dirname, "..");
const contentDir = path.relative(repoRoot, path.resolve(repoRoot, values.dir)) || ".";

const issues: Issue[] = [];

async function readJsonFiles(subdir: string): Promise<ContentFile[]> {
  const dir = path.join(repoRoot, contentDir, subdir);
  const names = await readdir(dir).then(
    (entries) => entries.filter((name) => name.endsWith(".json")).sort(),
    () => [],
  );
  const files: ContentFile[] = [];
  for (const name of names) {
    const file = path.posix.join(contentDir, subdir, name);
    try {
      files.push({ file, data: JSON.parse(await readFile(path.join(dir, name), "utf8")) });
    } catch (error) {
      issues.push({ level: "error", rule: "json", file, message: `Not valid JSON: ${(error as Error).message}` });
    }
  }
  return files;
}

function readBaseWeeks(ref: string): ContentFile[] {
  const weeksDir = path.posix.join(contentDir, "weeks");
  const git = (...args: string[]) => execFileSync("git", args, { cwd: repoRoot, encoding: "utf8" });
  const listed = git("ls-tree", "-r", "--name-only", ref, "--", weeksDir).split("\n").filter((name) => name.endsWith(".json"));
  return listed.map((file) => ({ file, data: JSON.parse(git("show", `${ref}:${file}`)) }));
}

const weeks = await readJsonFiles("weeks");
const seasons = await readJsonFiles("seasons");
const promptVersion = await readFile(path.join(repoRoot, "prompts", "VERSION"), "utf8").then(
  (text) => text.trim(),
  () => undefined,
);

issues.push(...validateContent({ weeks, seasons, ...(promptVersion === undefined ? {} : { promptVersion }) }));
if (values.base) issues.push(...compareWithBase(readBaseWeeks(values.base), weeks));

for (const issue of issues) {
  const where = issue.path ? `${issue.file} ${issue.path}` : issue.file;
  console.log(`${issue.level === "error" ? "error  " : "warning"} ${where}\n        [${issue.rule}] ${issue.message}`);
}
const errors = issues.filter((issue) => issue.level === "error").length;
const warnings = issues.length - errors;
console.log(`\n${contentDir}: ${weeks.length} week(s), ${seasons.length} season(s) — ${errors} error(s), ${warnings} warning(s)`);
process.exitCode = errors > 0 ? 1 : 0;
