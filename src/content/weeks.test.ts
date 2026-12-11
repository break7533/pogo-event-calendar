// @vitest-environment node
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { readFixture } from "../../tests/support/fixtures.ts";
import { readWeeks } from "./load.server.ts";
import { WeekSchema, type Week } from "./schema/index.ts";
import { latestPublished, publishedWeeks, weekView } from "./weeks.ts";

const baseline = WeekSchema.parse(await readFixture("probe/baseline-2026-12-06.json"));
const fixture = WeekSchema.parse(await readFixture("weeks/2026-12-07.json"));

/** The baseline moved by whole weeks: same items, new ids only where the dates show it. */
function weekAt(id: string, endsOn: string, extra: Partial<Week> = {}): Week {
  return { ...baseline, id, startsOn: id, endsOn, ...extra };
}
const nov29 = weekAt("2026-11-29", "2026-12-06");
const dec13 = weekAt("2026-12-13", "2026-12-20", {
  events: [...baseline.events, { ...baseline.events[0]!, id: "brand-new-event-2026-12-14", title: "Brand New Event", window: { start: { kind: "local", at: "2026-12-14T10:00" }, end: { kind: "local", at: "2026-12-14T12:00" } } }],
});

describe("latestPublished", () => {
  it("picks the newest published week and ignores fixtures", () => {
    expect(latestPublished([dec13, baseline])?.id).toBe("2026-12-13");
    expect(latestPublished([baseline, { ...fixture, id: "2027-01-03" }])?.id).toBe("2026-12-06");
  });

  it("is null when nothing is published", () => {
    expect(latestPublished([])).toBeNull();
    expect(latestPublished([fixture])).toBeNull();
  });
});

describe("weekView", () => {
  const weeks = [dec13, fixture, baseline, nov29];

  it("orders published weeks oldest first", () => {
    expect(publishedWeeks(weeks).map((week) => week.id)).toEqual(["2026-11-29", "2026-12-06", "2026-12-13"]);
  });

  it("has no previous week at the first end and no next week at the latest end", () => {
    const first = weekView(weeks, "2026-11-29");
    expect(first?.previous).toBeNull();
    expect(first?.next).toMatchObject({ id: "2026-12-06", latest: false });
    expect(first?.isLatest).toBe(false);

    const latest = weekView(weeks);
    expect(latest?.week.id).toBe("2026-12-13");
    expect(latest?.previous).toMatchObject({ id: "2026-12-06", latest: false });
    expect(latest?.next).toBeNull();
    expect(latest?.isLatest).toBe(true);
  });

  it("marks the next week as the latest when it is", () => {
    const middle = weekView(weeks, "2026-12-06");
    expect(middle?.previous?.id).toBe("2026-11-29");
    expect(middle?.next).toMatchObject({ id: "2026-12-13", latest: true });
  });

  it("lists items new since the previous week; none for the first week", () => {
    expect(weekView(weeks)?.newIds).toEqual(["brand-new-event-2026-12-14"]);
    expect(weekView(weeks, "2026-11-29")?.newIds).toEqual([]);
    expect(weekView([baseline])).toMatchObject({ previous: null, next: null, isLatest: true, newIds: [] });
  });

  it("is null for an unknown or unpublished week", () => {
    expect(weekView(weeks, "2099-01-04")).toBeNull();
    expect(weekView(weeks, "2026-12-07")).toBeNull();
    expect(weekView([])).toBeNull();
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
    await writeFile(path.join(dir, "2026-12-13.json"), JSON.stringify(dec13));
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
