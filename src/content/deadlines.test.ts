// @vitest-environment node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { civilToInstant } from "../lib/time/index.ts";
import { countdown, groupDeadlines } from "./deadlines.ts";
import { WeekSchema } from "./schema/index.ts";

const real = WeekSchema.parse(JSON.parse(await readFile(path.resolve(import.meta.dirname, "../../content/weeks/2026-12-06.json"), "utf8")));
const zone = "Europe/Lisbon";
const at = (day: number, hour: number, month = 12) => civilToInstant({ year: 2026, month, day, hour, minute: 0 }, zone);
const shape = (groups: ReturnType<typeof groupDeadlines>) => groups.map((group) => [group.label, group.deadlines.length]);

describe("groupDeadlines", () => {
  it("without a clock: this week by the week's end date, the rest later", () => {
    expect(shape(groupDeadlines(real, null))).toEqual([
      ["This week", 1],
      ["Later", 9],
    ]);
  });

  it("Saturday noon: Kingambit and the Champions backgrounds are within 48 hours", () => {
    const groups = groupDeadlines(real, { zone, now: at(12, 12) });
    expect(shape(groups)).toEqual([
      ["Next 48 hours", 1],
      ["Later", 9],
    ]);
    expect(groups[0]?.deadlines[0]?.label).toContain("Kingambit");
  });

  it("after the week: passed ones last, the rest by urgency", () => {
    expect(shape(groupDeadlines(real, { zone, now: at(14, 9) }))).toEqual([
      ["Next 48 hours", 1],
      ["Later", 8],
      ["Passed", 1],
    ]);
  });
});

describe("countdown", () => {
  const deadline = { at: { kind: "local" as const, at: "2026-12-13T21:00" } };
  it.each([
    [at(13, 20) + 20 * 60_000, "in 40 min"],
    [at(13, 16), "in 5 h"],
    [at(10, 9), "in 3 days"],
  ])("%s → %s", (now, text) => {
    expect(countdown(deadline, zone, now)).toBe(text);
  });

  it("is null once passed", () => {
    expect(countdown(deadline, zone, at(14, 9))).toBeNull();
  });
});
