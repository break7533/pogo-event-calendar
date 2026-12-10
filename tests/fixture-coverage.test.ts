// @vitest-environment node
// docs/fixture-coverage.md must map every non-blank line of the preview briefing to the fixture.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { validateContent } from "../src/content/validate/index.ts";
import { FIXTURES, readFixture } from "./support/fixtures.ts";

const root = path.resolve(import.meta.dirname, "..");
const preview = (await readFile(path.join(FIXTURES, "weeks/2026-12-07.preview.md"), "utf8")).split("\n");
const doc = await readFile(path.join(root, "docs/fixture-coverage.md"), "utf8");
const fixture = await readFixture("weeks/2026-12-07.json");

type Row = { line: number; excerpt: string; kind: string; paths: string[] };

const rows: Row[] = doc
  .split("\n")
  .filter((text) => /^\| \d+ \|/.test(text))
  .map((text) => {
    const cells = text.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, "|"));
    const [, line = "", excerpt = "", kind = "", paths = ""] = cells;
    return {
      line: Number(line),
      excerpt: excerpt.replace(/^`|`$/g, ""),
      kind,
      paths: [...paths.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? ""),
    };
  });

/** Resolves "events[some-id].windows[0].start": [n] = index, [id] = array item with that id. */
function resolve(document: unknown, pointer: string): unknown {
  let node: unknown = document;
  for (const [, name, selector] of pointer.matchAll(/([^.[\]]+)|\[([^\]]+)\]/g)) {
    if (name !== undefined) {
      node = node && typeof node === "object" ? (node as Record<string, unknown>)[name] : undefined;
    } else if (Array.isArray(node) && selector !== undefined) {
      node = /^\d+$/.test(selector)
        ? node[Number(selector)]
        : node.find((item) => (item as { id?: unknown } | null)?.id === selector);
    } else {
      return undefined;
    }
    if (node === undefined) return undefined;
  }
  return node;
}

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
    const broken = rows.flatMap((row) => row.paths.filter((p) => resolve(fixture, p) === undefined).map((p) => `${row.line}: ${p}`));
    expect(broken).toEqual([]);
  });

  it("resolves the path syntax as documented", () => {
    expect(resolve(fixture, "events[december-community-day-2026-12-12].windows[weekend].id")).toBe("weekend");
    expect(resolve(fixture, "highlights[0].rank")).toBe(1);
    expect(resolve(fixture, "events[no-such-event]")).toBeUndefined();
  });
});

describe("preview fixture", () => {
  it("passes the validator with no issues", () => {
    expect(validateContent({ weeks: [{ file: "tests/fixtures/weeks/2026-12-07.json", data: fixture }], seasons: [] })).toEqual([]);
  });
});
