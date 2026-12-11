// @vitest-environment node
// docs/fixture-coverage.md must map every non-blank line of the preview briefing to the fixture.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { validateContent } from "../src/content/validate/index.ts";
import { readCoverageRows, resolvePath } from "./support/coverage.ts";
import { FIXTURES, readFixture } from "./support/fixtures.ts";

const preview = (await readFile(path.join(FIXTURES, "weeks/2026-12-07.preview.md"), "utf8")).split("\n");
const fixture = await readFixture("weeks/2026-12-07.json");
const rows = await readCoverageRows();

const contentLines = preview.flatMap((text, index) => (text.trim() === "" ? [] : [index + 1]));

describe("fixture coverage", () => {
  it("has exactly one row per non-blank preview line (0 unmapped)", () => {
    expect(rows.map((row) => row.line)).toEqual(contentLines);
  });

  it("quotes each line correctly", () => {
    const mismatched = rows.filter((row) => !(preview[row.line - 1] ?? "").trim().startsWith(row.excerpt));
    expect(mismatched.map((row) => `${row.line}: ${row.excerpt}`)).toEqual([]);
  });

  it("gives every data and derived row at least one path", () => {
    expect(rows.filter((row) => !["data", "derived", "layout"].includes(row.kind)).map((row) => row.line)).toEqual([]);
    expect(rows.filter((row) => row.kind !== "layout" && row.paths.length === 0).map((row) => row.line)).toEqual([]);
  });

  it("only points at paths that exist in the fixture", () => {
    const broken = rows.flatMap((row) => row.paths.filter((p) => resolvePath(fixture, p) === undefined).map((p) => `${row.line}: ${p}`));
    expect(broken).toEqual([]);
  });

  it("resolves the path syntax as documented", () => {
    expect(resolvePath(fixture, "events[december-community-day-2026-12-12].windows[weekend].id")).toBe("weekend");
    expect(resolvePath(fixture, "highlights[0].rank")).toBe(1);
    expect(resolvePath(fixture, "events[no-such-event]")).toBeUndefined();
  });
});

describe("preview fixture", () => {
  it("passes the validator with no issues", () => {
    expect(validateContent({ weeks: [{ file: "tests/fixtures/weeks/2026-12-07.json", data: fixture }], seasons: [] })).toEqual([]);
  });
});
