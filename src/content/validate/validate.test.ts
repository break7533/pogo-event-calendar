// @vitest-environment node
import { describe, expect, it } from "vitest";
import { applyPatch, readFixture } from "../../../tests/support/fixtures.ts";
import { compareWithBase, validateContent, type ContentFile, type Issue } from "./index.ts";

const v1 = await readFixture("probe/probe-v1-2026-12-13.json");
const v2 = await readFixture("probe/probe-v2-2026-12-06.json");
const v3 = await readFixture("probe/probe-v3-2026-12-06.json");
const c3Run = await readFixture("probe/run-c3-2026-12-06.json");
const c4Run = await readFixture("probe/run-c4-2026-12-06.json");
const reviewedRun = await readFixture("probe/run-c4-reviewed-2026-12-06.json");
const baseline = await readFixture("probe/baseline-2026-12-06.json");
const exampleSeason = await readFixture("seasons/example-season.json");

const week = (data: unknown, name: string): ContentFile => ({ file: `content/weeks/${name}`, data });
const summary = (issues: Issue[]) => issues.map((issue) => `${issue.level} ${issue.rule} ${issue.path ?? "-"}`);
// v3's own warnings (two schedule/overview pages, the Sunday Max Battle pool); tests about other rules ignore them.
const withoutListingWarnings = (issues: Issue[]) =>
  issues.filter((issue) => !["listing-url", "rotation-gap", "prose-time", "rotation-id"].includes(issue.rule));
// Older runs predate the prose-time and rotation-id rules; the regression tests below ignore them.
const withoutProseTimes = (issues: Issue[]) => issues.filter((issue) => issue.rule !== "prose-time" && issue.rule !== "rotation-id");

describe("stable ids win over the naming rules", () => {
  it("does not ask to rename an id an earlier week already uses (PR #41: Lugia, Therian Formes)", () => {
    const renamed = (v1 as { news: { id: string }[] }).news[1]?.id ?? "";
    const earlier = { id: "2026-12-06", news: [{ id: renamed }] };
    const issues = validateContent({ weeks: [week(earlier, "2026-12-06.json"), week(v1, "2026-12-13.json")], seasons: [] });
    const v1Lines = summary(issues.filter((issue) => issue.file === "content/weeks/2026-12-13.json"));
    expect(v1Lines).not.toContain("warning slug-title news[1].id");
    // Without the earlier week the same id still gets the warning.
    expect(summary(validateContent({ weeks: [week(v1, "2026-12-13.json")], seasons: [] }))).toContain("warning slug-title news[1].id");
  });
});

describe("probe runs (real model output)", () => {
  it("v3 has no errors, only two schedule/overview pages and a missing Sunday Max Battle pool", () => {
    expect(summary(withoutProseTimes(validateContent({ weeks: [week(v3, "2026-12-06.json")], seasons: [] })))).toEqual([
      "warning rotation-gap rotations[1].entries",
      "warning listing-url sources[14].url",
      "warning listing-url sources[15].url",
    ]);
  });

  it("the fixed prompt-2 run (C4, PR #10) passes but misses the pools before mid-week changes", () => {
    expect(summary(withoutProseTimes(validateContent({ weeks: [week(c4Run, "2026-12-06.json")], seasons: [] })))).toEqual([
      "warning rotation-gap rotations[0].entries",
      "warning rotation-gap rotations[1].entries",
      "warning rotation-gap rotations[2].entries",
      "warning rotation-gap rotations[4].entries",
    ]);
  });

  it("the first scheduled run (C3, PR #7) shows every mistake found in its review", () => {
    expect(summary(withoutProseTimes(validateContent({ weeks: [week(c3Run, "2026-12-06.json")], seasons: [] })))).toEqual([
      "error event-outside-period events[6].window",
      "error event-outside-period events[7].window",
      "error event-outside-period events[8].window",
      "error rotation-outside-period rotations[3].entries[1].window",
      "warning slug-title events[1].id",
      "warning id-date news[3].id",
      "warning rotation-gap rotations[0].entries",
      "warning rotation-gap rotations[1].entries",
      "warning rotation-gap rotations[3].entries",
      "warning rotation-gap rotations[4].entries",
      "warning listing-url sources[10].url",
      "warning listing-url sources[11].url",
      "warning coverage-mismatch validationSummary.coverage.go-pass",
    ]);
  });

  it("v2 cites a listing page (spec §16) and misses the pools before mid-week changes", () => {
    expect(summary(withoutProseTimes(validateContent({ weeks: [week(v2, "2026-12-06.json")], seasons: [] })))).toEqual([
      "warning rotation-gap rotations[0].entries",
      "warning rotation-gap rotations[1].entries",
      "warning listing-url sources[5].url",
    ]);
  });

  it("v1 shows the errors found by hand in spec §16", () => {
    const issues = summary(validateContent({ weeks: [week(v1, "2026-12-13.json")], seasons: [] }));
    expect(issues.filter((line) => line.startsWith("error"))).toEqual([
      "error ref-unresolved deadlines[7].eventId",
      "error ref-unresolved deadlines[8].eventId",
      "error news-in-period news[3].occurs.start",
      "error ref-unresolved priorities[3].refIds[0]",
      "error season-id season.detected[0].id",
    ]);
    expect(issues).toEqual(
      expect.arrayContaining(["warning slug-title news[1].id", "warning listing-url sources[15].url"]),
    );
  });
});

describe("baseline and the review run (PR #16)", () => {
  it("the baseline has no issues at all", () => {
    expect(validateContent({ weeks: [week(baseline, "2026-12-06.json")], seasons: [] })).toEqual([]);
  });

  it("flags every prose time the review half-converted (2:00–17:00)", () => {
    const issues = validateContent({ weeks: [week(reviewedRun, "2026-12-06.json")], seasons: [] });
    expect(summary(issues)).toEqual([
      "warning prose-time events[8].notes[0]",
      "warning prose-time highlights[1].text",
      "warning prose-time news[2].points[0]",
      "warning prose-time news[6].points[0]",
      "warning prose-time news[7].points[0]",
      "warning prose-time news[8].points[0]",
      "warning prose-time news[9].points[0]",
      "warning prose-time news[10].points[0]",
      "warning prose-time news[11].points[0]",
      "warning prose-time news[12].points[0]",
      "warning prose-time news[16].points[0]",
      "warning prose-time news[17].points[0]",
      "warning prose-time priorities[2].reason",
    ]);
  });

  it("flags 12-hour times and single-digit hours in text, not 24-hour times or data fields", () => {
    const prose = (text: string) =>
      summary(validateContent({ weeks: [week(applyPatch(baseline, [{ op: "replace", path: "/intro", value: text }]), "2026-12-06.json")], seasons: [] }));
    expect(prose("Community Day runs 2:00–5:00 p.m. local time.")).toEqual(["warning prose-time intro"]);
    expect(prose("Raid Hour at 6 pm.")).toEqual(["warning prose-time intro"]);
    expect(prose("Featured hours 2:00–17:00.")).toEqual(["warning prose-time intro"]);
    expect(prose("Featured hours 14:00–17:00, extended 09:00–21:00.")).toEqual([]);
  });
});

describe("seasons", () => {
  it("the example season has no issues", () => {
    const issues = validateContent({ weeks: [], seasons: [{ file: "content/seasons/example-season.json", data: exampleSeason }] });
    expect(issues).toEqual([]);
  });

  it("a week can point at a registered season with status known", () => {
    const known = applyPatch(v3, [
      { op: "replace", path: "/season/status", value: "known" },
      { op: "replace", path: "/season/currentSeasonId", value: "example-season" },
    ]);
    const issues = validateContent({
      weeks: [week(known, "2026-12-06.json")],
      seasons: [{ file: "content/seasons/example-season.json", data: exampleSeason }],
    });
    expect(withoutListingWarnings(issues)).toEqual([]);
  });
});

describe("fixtures", () => {
  it("are exempt from the Sunday and source rules", () => {
    const fixture = applyPatch(v3, [
      { op: "replace", path: "/contentStatus", value: "fixture" },
      { op: "replace", path: "/id", value: "2026-12-07" },
      { op: "replace", path: "/startsOn", value: "2026-12-07" },
      { op: "replace", path: "/events/3/sourceIds", value: [] },
    ]);
    expect(withoutListingWarnings(validateContent({ weeks: [week(fixture, "2026-12-07.json")], seasons: [] }))).toEqual([]);
  });
});

describe("warnings", () => {
  it("flags coverage answers that contradict the items", () => {
    const contradicted = applyPatch(v3, [
      { op: "replace", path: "/validationSummary/coverage/hatch-day", value: "included" },
      { op: "replace", path: "/validationSummary/coverage/community-day", value: "none-announced" },
    ]);
    const issues = summary(validateContent({ weeks: [week(contradicted, "2026-12-06.json")], seasons: [] }));
    expect(issues).toEqual(
      expect.arrayContaining([
        "warning coverage-mismatch validationSummary.coverage.hatch-day",
        "warning coverage-mismatch validationSummary.coverage.community-day",
      ]),
    );
  });

  it("flags an item that cites an official source but is not marked official", () => {
    const underLabelled = applyPatch(v3, [{ op: "replace", path: "/events/7/verification", value: "single-source" }]);
    const issues = summary(validateContent({ weeks: [week(underLabelled, "2026-12-06.json")], seasons: [] }));
    expect(issues).toContain("warning verification events[7].verification");
  });

  it("flags a promptVersion that differs from prompts/VERSION", () => {
    const issues = validateContent({ weeks: [week(v3, "2026-12-06.json")], seasons: [], promptVersion: "2" });
    expect(summary(withoutListingWarnings(issues))).toEqual(["warning prompt-version promptVersion"]);
  });

  it("flags a reused id whose category changed between weeks", () => {
    const later = applyPatch(v3, [{ op: "replace", path: "/events/3/category", value: "event" }]);
    const issues = validateContent({ weeks: [week(v3, "2026-12-06.json"), week(later, "2026-12-13.json")], seasons: [] });
    expect(summary(issues)).toContain("warning category-changed events[3].category");
  });

  it("warns, without failing, when a news month may overlap the period", () => {
    const vague = applyPatch(v3, [{ op: "replace", path: "/news/0/occurs", value: { start: { kind: "month", month: "2026-12" }, end: { kind: "month", month: "2026-12" } } }]);
    const issues = validateContent({ weeks: [week(vague, "2026-12-06.json")], seasons: [] });
    expect(summary(issues).filter((line) => line.includes("news-in-period"))).toEqual(["warning news-in-period news[0].occurs.start"]);
  });
});

describe("compareWithBase", () => {
  const base = [week(v3, "2026-12-06.json")];

  it("accepts an unchanged week and appended corrections", () => {
    expect(compareWithBase(base, base)).toEqual([]);
    const corrected = applyPatch(v3, [{ op: "add", path: "/corrections", value: [{ on: "2026-12-08", text: "Raid Hour boss confirmed." }] }]);
    expect(compareWithBase(base, [week(corrected, "2026-12-06.json")])).toEqual([]);
  });

  it("rejects edits, rewritten corrections and deletions", () => {
    const edited = applyPatch(v3, [{ op: "replace", path: "/title", value: "Another title" }]);
    expect(summary(compareWithBase(base, [week(edited, "2026-12-06.json")]))).toEqual(["error published-changed -"]);

    const withCorrection = applyPatch(v3, [{ op: "add", path: "/corrections", value: [{ on: "2026-12-08", text: "First." }] }]);
    const rewritten = applyPatch(withCorrection, [{ op: "replace", path: "/corrections/0/text", value: "Changed." }]);
    expect(summary(compareWithBase([week(withCorrection, "2026-12-06.json")], [week(rewritten, "2026-12-06.json")]))).toEqual([
      "error published-changed corrections",
    ]);

    expect(summary(compareWithBase(base, []))).toEqual(["error published-deleted -"]);
  });

  it("ignores key order and fixture weeks", () => {
    const reordered = Object.fromEntries(Object.entries(v3 as Record<string, unknown>).reverse());
    expect(compareWithBase(base, [week(reordered, "2026-12-06.json")])).toEqual([]);
    const fixture = applyPatch(v3, [{ op: "replace", path: "/contentStatus", value: "fixture" }]);
    expect(compareWithBase([week(fixture, "2026-12-06.json")], [])).toEqual([]);
  });
});
