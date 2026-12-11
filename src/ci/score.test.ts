// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFixture } from "../../tests/support/fixtures.ts";
import { renderScores, scoreWeek, type KnownItem } from "./score.ts";

const known = ((await readFixture("probe/known-items-2026-12-06.json")) as { items: KnownItem[] }).items;
const baseline = await readFixture("probe/baseline-2026-12-06.json");
const promptTwoRun = await readFixture("probe/run-c4-2026-12-06.json");

describe("scoreWeek", () => {
  it("scores the baseline: clean and complete", () => {
    const score = scoreWeek(baseline, known);
    expect(score).toMatchObject({ errors: 0, warnings: 0, events: 14, rotations: 5, news: 19, deadlines: 10 });
    expect(score.known).toEqual({ found: 22, total: 22, missing: [] });
    expect(score.officialItems).toBe(25);
  });

  it("names the known items a weaker run missed", () => {
    const score = scoreWeek(promptTwoRun, known);
    expect(score.known.found).toBe(15);
    expect(score.known.missing).toEqual(
      expect.arrayContaining(["Tropical Paradise end", "News: Winter Holiday", "News: Chingling Hatch Day"]),
    );
  });
});

describe("renderScores", () => {
  it("renders one row per run and lists what each run missed", () => {
    const table = renderScores([
      { name: "baseline", score: scoreWeek(baseline, known) },
      { name: "prompt-2", score: scoreWeek(promptTwoRun, known) },
    ]);
    expect(table).toContain("| baseline | 0 | 0 | 14 | 5 | 19 | 10 |");
    expect(table).toContain("| 22/22 |");
    expect(table).toContain("- **prompt-2** misses: ");
    expect(table).not.toContain("- **baseline** misses");
  });
});
