// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFixture } from "../../tests/support/fixtures.ts";
import { WeekSchema } from "../content/schema/index.ts";
import { validateContent } from "../content/validate/index.ts";
import { guardVerdict } from "./guard.ts";
import { REPORT_MARKER, renderReport } from "./report.ts";

const v1 = WeekSchema.parse(await readFixture("probe/probe-v1-2026-12-13.json"));
const v3 = WeekSchema.parse(await readFixture("probe/probe-v3-2026-12-06.json"));
const file = "content/weeks/2026-12-13.json";
const changes = [{ status: "A", path: file }];

const report = renderReport({
  verdict: guardVerdict(changes, () => false),
  changes,
  weeks: [
    {
      file,
      week: v1,
      issues: validateContent({ weeks: [{ file, data: v1 }], seasons: [] }),
      links: [
        { url: v1.sources[0]?.url ?? "", outcome: "ok", status: 200, detail: "HTTP 200" },
        { url: v1.sources[1]?.url ?? "", outcome: "broken", status: 404, detail: "HTTP 404 (page not found)" },
      ],
      previous: { file: "content/weeks/2026-12-06.json", week: v3 },
    },
  ],
  otherIssues: [],
  otherLinks: [],
});

describe("renderReport", () => {
  it("starts with the sticky marker and the guard verdict", () => {
    expect(report.startsWith(`${REPORT_MARKER}\n## PR report\n\n**Guard:** \`weekly-auto\` · Adds one new week file for Sunday 2026-12-13.`)).toBe(true);
  });

  it("summarizes validation and links, listing only the problems", () => {
    expect(report).toContain("**Validation:** failed (5 errors, 17 warnings) · **Links:** 2 checked: 1 ok, 1 broken, 0 warnings");
    expect(report).toContain('- **error** `ref-unresolved` at `deadlines[7].eventId`: "go-pass-december-2026-12-01" does not match any event in this week.');
    expect(report).toContain("| **broken**: HTTP 404 (page not found) |");
    expect(report).not.toContain("| **ok**");
  });

  it("compares with the previous week, by id and by identity", () => {
    expect(report).toContain("#### Compared with 2026-12-06 (`content/weeks/2026-12-06.json`)");
    expect(report).toMatch(/- \*\*Events:\*\* \d+ new, \d+ continuing, \d+ not carried over\./);
    expect(report).toContain("Matched by identity, not id: Pokémon Champions Celebration (id was `pokemon-champions-celebration-event-2026-12-08`)");
    // v1 files Minior as seasonal-event, v3 as event: identity needs the same category, so it is flagged.
    expect(report).toContain("`minior-showers-geminids-2026-12-11` (**still running or upcoming: omitted?**)");
    expect(report).toContain("`tropical-paradise-2026-12-01` (ended)");
  });

  it("renders the items with the site's date format", () => {
    expect(report).toContain("### Week 13–20 Dec · ");
    expect(report).toContain("| Sat 12 Dec · 14:00 – Sun 13 Dec · 17:00 | December Community Day 2026 | Community Day | official | continuing |");
    expect(report).toContain("| season | **not-verified** |");
  });

  it("names the commit it checked, for the fixer task", () => {
    const sha = "0123456789abcdef0123456789abcdef01234567";
    const withSha = renderReport({ verdict: guardVerdict(changes, () => false), changes, weeks: [], otherIssues: [], otherLinks: [], headSha: sha });
    expect(withSha).toContain(`## PR report\n\nChecked commit \`${sha}\`.\n\n**Guard:**`);
  });

  it("explains a manual verdict", () => {
    const manual = renderReport({
      verdict: guardVerdict([{ status: "M", path: "src/app/root.tsx" }], () => true),
      changes: [{ status: "M", path: "src/app/root.tsx" }],
      weeks: [],
      otherIssues: [],
      otherLinks: [],
    });
    expect(manual).toContain("**Guard:** `manual` (needs a human review and merge)\n- src/app/root.tsx is not a week file");
    expect(manual).not.toContain("### Week");
  });
});

describe("news after the news window (C5)", () => {
  it("labels dropped news that starts after endsOn + 35 days, but still flags a GO Tour", () => {
    const template = v3.news[0];
    if (!template) throw new Error("fixture has no news");
    const later = (id: string, on: string, category: "community-day" | "go-tour") => ({
      ...structuredClone(template),
      id,
      category,
      occurs: { start: { kind: "date" as const, on }, end: { kind: "date" as const, on } },
    });
    // v1 is the week of 2026-12-13, so its news window ends 2027-01-24.
    const previous = { ...v3, news: [...v3.news, later("february-community-day-2027-02-06", "2027-02-06", "community-day"), later("pokemon-go-tour-test-2027-02-19", "2027-02-19", "go-tour")] };
    const text = renderReport({
      verdict: guardVerdict(changes, () => false),
      changes,
      weeks: [{ file, week: v1, issues: [], links: null, previous: { file: "content/weeks/2026-12-06.json", week: previous } }],
      otherIssues: [],
      otherLinks: [],
    });
    expect(text).toContain("`february-community-day-2027-02-06` (starts after the news window)");
    expect(text).toContain("`pokemon-go-tour-test-2027-02-19` (**still running or upcoming: omitted?**)");
  });
});

describe("season state (S3)", () => {
  it("marks a detected season known or new against the base branch's season files", async () => {
    const { readFile } = await import("node:fs/promises");
    const path = await import("node:path");
    const { WeekSchema } = await import("../content/schema/index.ts");
    const real = WeekSchema.parse(JSON.parse(await readFile(path.resolve(import.meta.dirname, "../../content/weeks/2026-12-06.json"), "utf8")));
    const section = (knownSeasonIds: string[]) => ({ file: "content/weeks/2026-12-06.json", week: real, issues: [], links: null, knownSeasonIds });
    const render = (known: string[]) =>
      renderReport({ verdict: { label: "weekly-auto", reasons: [] }, changes: [], weeks: [section(known)], otherIssues: [], otherLinks: [] });
    expect(render([])).toContain("Daydream Destinations (`daydream-destinations`, Tue 1 Dec 2026 · 10:00 – Mon 1 Mar 2027 · 10:00) · new: proposed in a season-proposal PR when this week is merged");
    expect(render(["daydream-destinations"])).toContain("· known");
  });
});

describe("auto-merge line (S2)", () => {
  it("shows the decision under the guard for weekly-auto PRs only", async () => {
    const { decideMerge } = await import("./automerge.ts");
    const verdict = { label: "weekly-auto" as const, reasons: ["Adds one new week file."] };
    const merge = decideMerge({ verdict, branch: "week/2026-12-13-1000", errors: 0, researchLogWarnings: 0, brokenLinks: 0, leekDuckMissing: 0, reviewed: false });
    const text = renderReport({ verdict, changes: [], weeks: [], otherIssues: [], otherLinks: [], merge });
    expect(text).toContain("**Auto-merge:** no; waiting for or blocked by: review line from the weekly review.");
    const manual = renderReport({ verdict: { label: "manual", reasons: ["x"] }, changes: [], weeks: [], otherIssues: [], otherLinks: [], merge });
    expect(manual).not.toContain("Auto-merge");
  });
});

