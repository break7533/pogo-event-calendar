/**
 * Auto-merge guard (spec §10, D16). A PR is `weekly-auto` only when it adds exactly one new
 * week file, `content/weeks/<Sunday>.json`, that does not exist on the base branch. Anything
 * else is `manual`. The verdict only labels the PR; merging comes in S2.
 */
import { dayOfWeek, isIsoDate } from "../lib/time/index.ts";

/** One line of `git diff --name-status --no-renames`: status letter + path. */
export type FileChange = { status: string; path: string };

export type Verdict = { label: "weekly-auto" | "manual"; reasons: string[]; weekId?: string };

const WEEK_PATH_RE = /^content\/weeks\/([^/]+)\.json$/;
const STATUS_NAMES: Record<string, string> = { A: "added", M: "modified", D: "deleted", T: "changed in type", C: "copied" };

export function parseNameStatus(output: string): FileChange[] {
  return output
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => {
      const [status = "", ...rest] = line.split("\t");
      return { status: status.charAt(0), path: rest.at(-1) ?? "" };
    });
}

export function guardVerdict(changes: FileChange[], existsOnBase: (path: string) => boolean): Verdict {
  if (changes.length !== 1) {
    return {
      label: "manual",
      reasons: [
        changes.length === 0
          ? "The PR changes no files."
          : `The PR changes ${changes.length} files; weekly-auto needs exactly one new week file.`,
      ],
    };
  }

  const [change] = changes as [FileChange];
  const weekId = WEEK_PATH_RE.exec(change.path)?.[1];
  if (weekId === undefined) {
    return { label: "manual", reasons: [`${change.path} is not a week file (content/weeks/YYYY-MM-DD.json).`] };
  }
  const reasons: string[] = [];
  if (!isIsoDate(weekId)) {
    reasons.push(`${change.path}: "${weekId}" is not a date.`);
  } else if (dayOfWeek(weekId) !== 0) {
    reasons.push(`${weekId} is not a Sunday.`);
  }
  if (change.status !== "A") {
    reasons.push(`${change.path} is ${STATUS_NAMES[change.status] ?? `"${change.status}"`}, not added.`);
  }
  if (existsOnBase(change.path)) {
    reasons.push(`${change.path} already exists on the base branch; that week is already published.`);
  }

  if (reasons.length > 0) return { label: "manual", reasons };
  return { label: "weekly-auto", reasons: [`Adds one new week file for Sunday ${weekId}.`], weekId };
}
