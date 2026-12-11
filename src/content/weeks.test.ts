// @vitest-environment node
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { readFixture } from "../../tests/support/fixtures.ts";
import { readWeeks } from "./load.server.ts";
import { WeekSchema, type Week } from "./schema/index.ts";
import { latestPublished } from "./weeks.ts";

const baseline = WeekSchema.parse(await readFixture("probe/baseline-2026-12-06.json"));
const fixture = WeekSchema.parse(await readFixture("weeks/2026-12-07.json"));
const later: Week = { ...baseline, id: "2026-12-13", startsOn: "2026-12-13", endsOn: "2026-12-20" };

describe("latestPublished", () => {
  it("picks the newest published week and ignores fixtures", () => {
    expect(latestPublished([later, baseline])?.id).toBe("2026-12-13");
    expect(latestPublished([baseline, { ...fixture, id: "2027-01-03" }])?.id).toBe("2026-12-06");
  });

  it("is null when nothing is published", () => {
    expect(latestPublished([])).toBeNull();
    expect(latestPublished([fixture])).toBeNull();
  });
});

describe("readWeeks", () => {
  let dir = "";
  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("reads every week file, schema-checked", async () => {
    dir = await mkdtemp(path.join(tmpdir(), "weeks-"));
    await writeFile(path.join(dir, "2026-12-06.json"), JSON.stringify(baseline));
    await writeFile(path.join(dir, "2026-12-13.json"), JSON.stringify(later));
    await writeFile(path.join(dir, "notes.txt"), "not a week");
    expect((await readWeeks(dir)).map((week) => week.id)).toEqual(["2026-12-06", "2026-12-13"]);
  });

  it("returns no weeks when the folder does not exist", async () => {
    expect(await readWeeks(path.join(tmpdir(), "no-such-weeks-folder"))).toEqual([]);
  });

  it("stops on a file that fails the schema", async () => {
    dir = await mkdtemp(path.join(tmpdir(), "weeks-"));
    await writeFile(path.join(dir, "2026-12-06.json"), JSON.stringify({ ...baseline, title: 3 }));
    await expect(readWeeks(dir)).rejects.toThrow("does not match the week schema");
  });
});
