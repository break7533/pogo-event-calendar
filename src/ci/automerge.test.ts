// @vitest-environment node
import { describe, expect, it } from "vitest";
import { decideMerge, hasReviewLine, mergeLine, type MergeInput } from "./automerge.ts";

const clean: MergeInput = {
  verdict: { label: "weekly-auto", reasons: ["Adds one new week file for Sunday 2026-12-13."] },
  branch: "week/2026-12-13-1000",
  errors: 0,
  researchLogWarnings: 0,
  brokenLinks: 0,
  leekDuckMissing: 0,
  reviewed: true,
};

describe("decideMerge", () => {
  it("merges a clean, reviewed weekly PR", () => {
    expect(decideMerge(clean)).toEqual({ merge: true, dryRun: false, blockers: [] });
  });

  it.each<[string, Partial<MergeInput>, string]>([
    ["a manual PR stays open", { verdict: { label: "manual", reasons: ["Touches prompts/."] } }, "not a weekly-auto PR"],
    ["a branch the research task did not make", { branch: "phase/w9-something" }, "branch is not week/…"],
    ["an invalid week stays open", { errors: 2 }, "2 validation errors"],
    ["a broken source link", { brokenLinks: 1 }, "1 broken link"],
    ["links that were not checked", { brokenLinks: null }, "links not checked"],
    ["dropped research items", { researchLogWarnings: 3 }, "3 research-log warnings"],
    ["Leek Duck entries the week misses", { leekDuckMissing: 2 }, "2 Leek Duck items missing"],
    ["a Leek Duck list that could not be read", { leekDuckMissing: null }, "Leek Duck list not checked"],
    ["a green research commit before the review", { reviewed: false }, "review line from the weekly review"],
  ])("blocks %s", (_name, change, blocker) => {
    const decision = decideMerge({ ...clean, ...change });
    expect(decision.merge).toBe(false);
    expect(decision.blockers).toContain(blocker);
  });

  it("decides for -dryrun branches but marks them dry runs", () => {
    expect(decideMerge({ ...clean, branch: "week/2030-12-08-test-dryrun" })).toEqual({ merge: true, dryRun: true, blockers: [] });
  });
});

describe("hasReviewLine", () => {
  const week = (warnings: unknown) => ({ validationSummary: { warnings } });
  it("finds the review line or the fix-after-review line", () => {
    expect(hasReviewLine(week(["Other note.", "Reviewed by the weekly fix task: fixed none; checked 17 facts…"]))).toBe(true);
    expect(hasReviewLine(week(["Fixed after review by the weekly fix task: schema (2)."]))).toBe(true);
  });

  it("is false without one, and on odd data", () => {
    expect(hasReviewLine(week(["The weekly fix task will review this."]))).toBe(false);
    expect(hasReviewLine(week("Reviewed by the weekly fix task"))).toBe(false);
    expect(hasReviewLine(null)).toBe(false);
  });
});

describe("mergeLine", () => {
  it("says what happens, or what it waits for", () => {
    expect(mergeLine(decideMerge(clean))).toBe("**Auto-merge:** merges once Checks passes.");
    expect(mergeLine(decideMerge({ ...clean, reviewed: false, researchLogWarnings: 1 }))).toBe(
      "**Auto-merge:** no; waiting for or blocked by: 1 research-log warning, review line from the weekly review.",
    );
    expect(mergeLine(decideMerge({ ...clean, branch: "week/x-dryrun" }))).toContain("dry run");
  });
});
