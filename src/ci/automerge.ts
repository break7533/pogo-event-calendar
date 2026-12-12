/**
 * Auto-merge decision for a weekly PR (spec §10, S2). Computed by the PR helpers job (base
 * branch code, PR head as data); the automerge job only acts on it. A weekly PR merges by itself
 * only when every condition holds; anything else waits for a human.
 */
import type { Verdict } from "./guard.ts";

/**
 * Lines the review step adds once it has reviewed the week: /weekly's review (C5,
 * prompts/weekly-review.md) and, for older PRs, the ChatGPT fix task.
 */
export const REVIEW_LINES = ["Reviewed by the weekly review", "Reviewed by the weekly fix task", "Fixed after review by the weekly fix task"];

/** A branch ending like this gets the full decision but is never merged (S2 test PRs). */
export const DRY_RUN_SUFFIX = "-dryrun";

export type MergeInput = {
  verdict: Verdict;
  /** PR head branch, e.g. "week/2026-12-13-1000". */
  branch: string;
  /** Validation errors in the week file (schema and content rules). */
  errors: number;
  /** research-log warnings: items the research log names that the file lacks. */
  researchLogWarnings: number;
  /** Source links that returned 404/410; null when links were not checked. */
  brokenLinks: number | null;
  /** leekduck-missing warnings: Leek Duck entries the week neither covers nor explains; null when the list could not be read. */
  leekDuckMissing: number | null;
  /** The week file's validationSummary.warnings has a review line. */
  reviewed: boolean;
};

export type MergeDecision = { merge: boolean; dryRun: boolean; blockers: string[] };

/** True when the week data carries the review line (weekly review, or the older fix task). Works on any parsed JSON. */
export function hasReviewLine(data: unknown): boolean {
  const warnings = (data as { validationSummary?: { warnings?: unknown } } | null)?.validationSummary?.warnings;
  return Array.isArray(warnings) && warnings.some((line) => typeof line === "string" && REVIEW_LINES.some((start) => line.startsWith(start)));
}

export function decideMerge(input: MergeInput): MergeDecision {
  const blockers: string[] = [];
  if (input.verdict.label !== "weekly-auto") blockers.push("not a weekly-auto PR");
  if (!input.branch.startsWith("week/")) blockers.push("branch is not week/…");
  if (input.errors > 0) blockers.push(`${input.errors} validation error${input.errors === 1 ? "" : "s"}`);
  if (input.brokenLinks === null) blockers.push("links not checked");
  else if (input.brokenLinks > 0) blockers.push(`${input.brokenLinks} broken link${input.brokenLinks === 1 ? "" : "s"}`);
  if (input.researchLogWarnings > 0) blockers.push(`${input.researchLogWarnings} research-log warning${input.researchLogWarnings === 1 ? "" : "s"}`);
  if (input.leekDuckMissing === null) blockers.push("Leek Duck list not checked");
  else if (input.leekDuckMissing > 0) blockers.push(`${input.leekDuckMissing} Leek Duck item${input.leekDuckMissing === 1 ? "" : "s"} missing`);
  if (!input.reviewed) blockers.push("review line from the weekly review");
  return { merge: blockers.length === 0, dryRun: input.branch.endsWith(DRY_RUN_SUFFIX), blockers };
}

/** The report line: "**Auto-merge:** …". */
export function mergeLine(decision: MergeDecision): string {
  if (!decision.merge) return `**Auto-merge:** no; waiting for or blocked by: ${decision.blockers.join(", ")}.`;
  if (decision.dryRun) return "**Auto-merge:** dry run: would merge once Checks passes (this branch is never merged).";
  return "**Auto-merge:** merges once Checks passes.";
}
