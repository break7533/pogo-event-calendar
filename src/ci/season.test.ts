// @vitest-environment node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { WeekSchema } from "../content/schema/index.ts";
import { validateContent } from "../content/validate/index.ts";
import { buildSeasonFile, detectSeasons, proposalBody } from "./season.ts";

const week = WeekSchema.parse(JSON.parse(await readFile(path.resolve(import.meta.dirname, "../../content/weeks/2026-12-06.json"), "utf8")));
const detected = week.season.detected![0]!;

describe("detectSeasons", () => {
  it("marks each detected season known (has a file) or new, once", () => {
    expect(detectSeasons(week, new Set()).map(({ season, status }) => [season.id, status])).toEqual([["daydream-destinations", "new"]]);
    expect(detectSeasons(week, new Set(["daydream-destinations"]))[0]?.status).toBe("known");
    const twice = { ...week, season: { ...week.season, detected: [detected, detected] } };
    expect(detectSeasons(twice, new Set())).toHaveLength(1);
  });
});

describe("buildSeasonFile", () => {
  const season = buildSeasonFile(detected, week);

  it("builds a season file that passes the validator", () => {
    expect(validateContent({ weeks: [], seasons: [{ file: "content/seasons/daydream-destinations.json", data: season }] })).toEqual([]);
  });

  it("carries the facts, only the cited sources, and the proposed palette", () => {
    expect(season).toMatchObject({ id: "daydream-destinations", name: "Daydream Destinations", startsAt: detected.startsAt, endsAt: detected.endsAt, bonuses: detected.bonuses });
    expect(season.sources.map((source) => source.id)).toEqual(detected.sourceIds);
    expect(season.theme).toEqual({ version: 1, light: detected.themeProposal!.light, contrastNotes: detected.themeProposal!.rationale });
  });

  it("leaves the theme out when nothing was proposed (neutral)", () => {
    const plain = { ...detected };
    delete plain.themeProposal;
    expect(buildSeasonFile(plain, week).theme).toBeUndefined();
  });
});

describe("proposalBody", () => {
  it("states where it came from, never auto-merges, and checks the palette like CI", () => {
    const body = proposalBody(buildSeasonFile(detected, week), detected, week);
    expect(body).toContain("## Season proposal: Daydream Destinations");
    expect(body).toContain("week of 6 December 2026");
    expect(body).toContain("**Never merged automatically:**");
    expect(body).toContain("| text on background | 13.49:1 | pass |");
    expect(body).toContain("| primary on surface | 7.85:1 | pass |");
    expect(body).toContain("**Rationale:**");
  });

  it("flags a failing pair", () => {
    const pale = { ...detected, themeProposal: { ...detected.themeProposal!, light: { ...detected.themeProposal!.light, text: "#BBBBBB" } } };
    expect(proposalBody(buildSeasonFile(pale, week), pale, week)).toMatch(/\| text on background \| [\d.]+:1 \| \*\*fail\*\*/);
  });
});
