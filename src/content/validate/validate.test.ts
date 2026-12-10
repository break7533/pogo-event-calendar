// @vitest-environment node
import { describe, expect, it } from "vitest";
import { applyPatch, readFixture } from "../../../tests/support/fixtures.ts";
import { compareWithBase, validateContent, type ContentFile, type Issue } from "./index.ts";

const v1 = await readFixture("probe/probe-v1-2026-12-13.json");
const v2 = await readFixture("probe/probe-v2-2026-12-06.json");
const v3 = await readFixture("probe/probe-v3-2026-12-06.json");
const exampleSeason = await readFixture("seasons/example-season.json");

const week = (data: unknown, name: string): ContentFile => ({ file: `content/weeks/${name}`, data });
const summary = (issues: Issue[]) => issues.map((issue) => `${issue.level} ${issue.rule} ${issue.path ?? "-"}`);

describe("probe runs (real model output)", () => {
  it("v3 has no issues", () => {
    expect(validateContent({ weeks: [week(v3, "2026-12-06.json")], seasons: [] })).toEqual([]);
  });

  it("v2 only cites a listing page (spec §16)", () => {
    expect(summary(validateContent({ weeks: [week(v2, "2026-12-06.json")], seasons: [] }))).toEqual([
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
    expect(issues).toEqual([]);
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
    expect(validateContent({ weeks: [week(fixture, "2026-12-07.json")], seasons: [] })).toEqual([]);
  });
});

describe("warnings", () => {
  it("flags a promptVersion that differs from prompts/VERSION", () => {
    const issues = validateContent({ weeks: [week(v3, "2026-12-06.json")], seasons: [], promptVersion: "2" });
    expect(summary(issues)).toEqual(["warning prompt-version promptVersion"]);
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
