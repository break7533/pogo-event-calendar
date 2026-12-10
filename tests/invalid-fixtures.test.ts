// @vitest-environment node
// Every file in tests/fixtures/invalid/ breaks exactly one rule and must fail with its expected message.
import { readdir } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { validateContent, type ContentFile, type Issue, type Level } from "../src/content/validate/index.ts";
import { applyPatch, FIXTURES, readFixture, type PatchOp } from "./support/fixtures.ts";

type FileSpec = { from: string; patch?: PatchOp[] };
type Expected = { level: Level; rule: string; path?: string; message: string };
type InvalidFixture = {
  description: string;
  weeks?: Record<string, FileSpec>;
  seasons?: Record<string, FileSpec>;
  expect: Expected[];
};

async function materialize(specs: Record<string, FileSpec> | undefined, dir: string): Promise<ContentFile[]> {
  return Promise.all(
    Object.entries(specs ?? {}).map(async ([name, spec]) => ({
      file: `content/${dir}/${name}`,
      data: applyPatch(await readFixture(spec.from), spec.patch ?? []),
    })),
  );
}

const names = (await readdir(path.join(FIXTURES, "invalid"))).filter((name) => name.endsWith(".json")).sort();
const show = (issues: Issue[]) => issues.map((issue) => `${issue.level} [${issue.rule}] ${issue.path ?? ""} ${issue.message}`);

describe("invalid fixtures", () => {
  it("exist", () => {
    expect(names.length).toBeGreaterThan(0);
  });

  it.each(names)("%s fails with its expected message", async (name) => {
    const fixture = (await readFixture(`invalid/${name}`)) as InvalidFixture;
    const issues = validateContent({
      weeks: await materialize(fixture.weeks, "weeks"),
      seasons: await materialize(fixture.seasons, "seasons"),
    });

    for (const expected of fixture.expect) {
      const found = issues.some(
        (issue) =>
          issue.level === expected.level &&
          issue.rule === expected.rule &&
          (expected.path === undefined || issue.path === expected.path) &&
          issue.message.includes(expected.message),
      );
      expect(found, `${fixture.description}\nexpected: ${JSON.stringify(expected)}\nactual:\n${show(issues).join("\n")}`).toBe(true);
    }

    // The fixture isolates its rule: no errors from other rules.
    const expectedRules = new Set(fixture.expect.filter((item) => item.level === "error").map((item) => item.rule));
    const otherErrors = issues.filter((issue) => issue.level === "error" && !expectedRules.has(issue.rule));
    expect(show(otherErrors)).toEqual([]);
  });
});
