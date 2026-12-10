// @vitest-environment node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { z } from "zod";
import type { TimePoint, TimeWindow } from "../../lib/time/index.ts";
import { CATEGORIES, CATEGORY_IDS } from "../categories.ts";
import { TimePointSchema, WindowSchema } from "./common.ts";
import { renderWeekJsonSchema, WEEK_JSON_SCHEMA_PATH } from "./json-schema.ts";
import { SeasonSchema } from "./season.ts";
import { COVERAGE_AREAS, WeekSchema } from "./week.ts";

const root = path.resolve(import.meta.dirname, "../../..");
const readText = (relative: string) => readFile(path.join(root, relative), "utf8");
const probe: unknown = JSON.parse(await readText("tests/fixtures/probe/probe-v3-2026-12-06.json"));

type Key = string | number;

/** Copy of the probe with one change at `keys` (`undefined` value = delete). */
function probeWith(keys: Key[], value: unknown): unknown {
  const copy = structuredClone(probe);
  let node = copy as Record<Key, unknown>;
  for (const key of keys.slice(0, -1)) node = node[key] as Record<Key, unknown>;
  const last = keys.at(-1) as Key;
  if (value === undefined) delete node[last];
  else node[last] = value;
  return copy;
}

function issues(schema: z.ZodType, value: unknown): string[] {
  const result = schema.safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
}

describe("WeekSchema", () => {
  it("parses the v3 probe (obsolete change fields removed, promptVersion added)", () => {
    expect(issues(WeekSchema, probe)).toEqual([]);
  });

  const invalid: [string, Key[], unknown, string][] = [
    ["an unknown top-level key", ["notes"], "x", ""],
    ["an obsolete change field", ["events", 0, "change"], "new", "events.0"],
    ["schemaVersion 2", ["schemaVersion"], 2, "schemaVersion"],
    ["an unknown contentStatus", ["contentStatus"], "draft", "contentStatus"],
    ["a missing promptVersion", ["promptVersion"], undefined, "promptVersion"],
    ["a non-kebab id", ["events", 0, "id"], "Community_Day", "events.0.id"],
    ["an http source URL", ["sources", 0, "url"], "http://pokemongolive.com/news", "sources.0.url"],
    ["a local time with seconds", ["events", 0, "window", "start"], { kind: "local", at: "2026-12-13T14:00:00" }, "events.0.window.start.at"],
    ["a raw offset as zone", ["events", 0, "window", "start"], { kind: "zoned", at: "2026-12-13T14:00", zone: "-08:00" }, "events.0.window.start.zone"],
    ["an impossible date", ["events", 0, "window", "end"], { kind: "date", on: "2026-02-30" }, "events.0.window.end.on"],
    ["an unknown category", ["events", 0, "category"], "festival", "events.0.category"],
    ["a missing coverage area", ["validationSummary", "coverage", "max-monday"], undefined, "validationSummary.coverage"],
    ["an extra coverage area", ["validationSummary", "coverage", "breakthrough"], "included", "validationSummary.coverage"],
    ["highlight rank 4", ["highlights", 0, "rank"], 4, "highlights.0.rank"],
    ["four featured events", ["featuredEventIds"], ["a", "b", "c", "d"], "featuredEventIds"],
    ["equal daily hours", ["events", 0, "window", "daily"], { from: "17:00", to: "17:00" }, "events.0.window.daily"],
    ["whitespace-only text", ["title"], "   ", "title"],
    ["a timestamp without Z", ["generatedAt"], "2026-12-10T17:07:59", "generatedAt"],
  ];

  it.each(invalid)("rejects %s", (_label, keys, value, expectedPath) => {
    const found = issues(WeekSchema, probeWith(keys, value));
    expect(found.length).toBeGreaterThan(0);
    expect(found.some((issue) => issue.startsWith(`${expectedPath}:`) || issue.startsWith(`${expectedPath}.`))).toBe(true);
  });
});

describe("SeasonSchema", () => {
  const tokens = {
    primary: "#3E4C6B",
    secondary: "#C9D1E3",
    accent: "#E8ECF5",
    background: "#F5F7FB",
    surface: "#FFFFFF",
    text: "#1D2433",
    border: "#D5DBE8",
  };
  const season = {
    schemaVersion: 1,
    id: "daydream-destinations",
    name: "Daydream Destinations",
    startsAt: { kind: "local", at: "2026-12-01T10:00" },
    endsAt: { kind: "local", at: "2027-03-01T10:00" },
    verification: "official",
    sourceIds: ["s1"],
    sources: [
      {
        id: "s1",
        name: "Pokémon GO: Daydream Destinations",
        url: "https://pokemongolive.com/news/daydream-destinations",
        type: "official",
        checkedAt: "2026-12-10",
      },
    ],
    theme: { version: 1, light: tokens },
  };

  it("parses a season with a theme", () => {
    expect(issues(SeasonSchema, season)).toEqual([]);
  });

  it("rejects a bad color and a missing start", () => {
    expect(issues(SeasonSchema, { ...season, theme: { version: 1, light: { ...tokens, text: "#123" } } })).toEqual([
      "theme.light.text: must be a #RRGGBB color",
    ]);
    expect(issues(SeasonSchema, { ...season, startsAt: undefined })).toHaveLength(1);
  });
});

describe("types", () => {
  it("match the time library exactly", () => {
    expectTypeOf<z.infer<typeof TimePointSchema>>().toEqualTypeOf<TimePoint>();
    expectTypeOf<z.infer<typeof WindowSchema>>().toEqualTypeOf<TimeWindow>();
  });
});

describe("categories", () => {
  it("have unique ids, labels and Lucide icon names", () => {
    expect(new Set(CATEGORY_IDS).size).toBe(CATEGORIES.length);
    for (const category of CATEGORIES) {
      expect(category.label.trim()).not.toBe("");
      expect(category.icon).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });
});

describe("week.schema.json", () => {
  it("is up to date (run `npm run schema`)", async () => {
    expect(await readText(WEEK_JSON_SCHEMA_PATH)).toBe(renderWeekJsonSchema());
  });

  it("is strict and requires the fixed fields", () => {
    const schema = JSON.parse(renderWeekJsonSchema());
    expect(schema.additionalProperties).toBe(false);
    expect(schema.required).toEqual(expect.arrayContaining(["schemaVersion", "id", "promptVersion", "validationSummary"]));
    expect(schema.$defs.Category.enum).toEqual(CATEGORY_IDS);
    expect(schema.properties.validationSummary.properties.coverage.required).toEqual([...COVERAGE_AREAS]);
    expect(schema.$defs.TimePoint.oneOf ?? schema.$defs.TimePoint.anyOf).toHaveLength(5);
  });
});
