import { describe, expect, it } from "vitest";
import { guardVerdict, parseNameStatus } from "./guard.ts";

const nowhere = () => false;

describe("parseNameStatus", () => {
  it("reads git --name-status lines", () => {
    expect(parseNameStatus("A\tcontent/weeks/2026-12-13.json\nM\tsrc/app/root.tsx\n")).toEqual([
      { status: "A", path: "content/weeks/2026-12-13.json" },
      { status: "M", path: "src/app/root.tsx" },
    ]);
  });
});

describe("guardVerdict", () => {
  it("allows exactly one new week file for a Sunday", () => {
    expect(guardVerdict([{ status: "A", path: "content/weeks/2026-12-13.json" }], nowhere)).toEqual({
      label: "weekly-auto",
      reasons: ["Adds one new week file for Sunday 2026-12-13."],
      weekId: "2026-12-13",
    });
  });

  it("is manual for code changes, with one clear reason", () => {
    expect(guardVerdict([{ status: "M", path: "src/app/root.tsx" }], () => true)).toEqual({
      label: "manual",
      reasons: ["src/app/root.tsx is not a week file (content/weeks/YYYY-MM-DD.json)."],
    });
  });

  it("is manual for more than one file, even two week files", () => {
    const changes = [
      { status: "A", path: "content/weeks/2026-12-13.json" },
      { status: "A", path: "content/weeks/2026-12-20.json" },
    ];
    expect(guardVerdict(changes, nowhere)).toEqual({
      label: "manual",
      reasons: ["The PR changes 2 files; weekly-auto needs exactly one new week file."],
    });
  });

  it("is manual for edits to a week (corrections are reviewed by hand)", () => {
    const verdict = guardVerdict([{ status: "M", path: "content/weeks/2026-12-13.json" }], () => true);
    expect(verdict.label).toBe("manual");
    expect(verdict.reasons).toEqual([
      "content/weeks/2026-12-13.json is modified, not added.",
      "content/weeks/2026-12-13.json already exists on the base branch; that week is already published.",
    ]);
  });

  it("is manual for a week that is already on the base branch (duplicate PR)", () => {
    const verdict = guardVerdict([{ status: "A", path: "content/weeks/2026-12-13.json" }], () => true);
    expect(verdict.label).toBe("manual");
  });

  it("is manual for a non-Sunday or non-date file name", () => {
    expect(guardVerdict([{ status: "A", path: "content/weeks/2026-12-14.json" }], nowhere).reasons).toEqual(["2026-12-14 is not a Sunday."]);
    expect(guardVerdict([{ status: "A", path: "content/weeks/latest.json" }], nowhere).reasons).toEqual([
      'content/weeks/latest.json: "latest" is not a date.',
    ]);
  });

  it("is manual for seasons, deletions and empty PRs", () => {
    expect(guardVerdict([{ status: "A", path: "content/seasons/daydream-destinations.json" }], nowhere).label).toBe("manual");
    expect(guardVerdict([{ status: "D", path: "content/weeks/2026-12-13.json" }], () => true).label).toBe("manual");
    expect(guardVerdict([], nowhere).reasons).toEqual(["The PR changes no files."]);
  });
});
