/** Content validator (spec §8). Pure: takes parsed files, returns issues. CLI: scripts/validate-content.ts. */
import type { z } from "zod";
import { SeasonSchema, WeekSchema, type Season, type Week } from "../schema/index.ts";
import { formatPath, reporter, sortIssues, type ContentFile, type Issue, type Report } from "./issues.ts";
import { salvageWeek } from "./salvage.ts";
import { validateSeason, validateSeasonRegistry } from "./season.ts";
import { validateWeek } from "./week.ts";

export { compareWithBase } from "./base.ts";
export type { ContentFile, Issue, Level } from "./issues.ts";

export type ContentInput = {
  weeks: ContentFile[];
  seasons: ContentFile[];
  /** Contents of prompts/VERSION, when it exists. */
  promptVersion?: string;
};

function parse<T>(schema: z.ZodType<T>, file: ContentFile, report: Report): T | null {
  const result = schema.safeParse(file.data);
  if (result.success) return result.data;
  for (const issue of result.error.issues) {
    report("error", "schema", formatPath(issue.path) || undefined, issue.message);
  }
  return null;
}

type Loose = Record<string, unknown>;
const looseList = (value: unknown): Loose[] => (Array.isArray(value) ? (value as Loose[]) : []);

/** A raw week file's id and item ids; works on files that fail the schema too. */
function rawWeekIds(data: unknown): { weekId: string | null; ids: string[] } {
  const week = (data && typeof data === "object" ? data : {}) as Loose;
  const items = [...looseList(week.events), ...looseList(week.rotations), ...looseList(week.news)];
  return { weekId: typeof week.id === "string" ? week.id : null, ids: items.flatMap((item) => (typeof item.id === "string" ? [item.id] : [])) };
}

export function validateContent(input: ContentInput): Issue[] {
  const issues: Issue[] = [];
  const weekIds = input.weeks.map((file) => rawWeekIds(file.data));
  /** Item ids of every week file before `weekId`. */
  const earlierIds = (weekId: string) =>
    new Set(weekIds.flatMap((entry) => (entry.weekId !== null && entry.weekId < weekId ? entry.ids : [])));

  const seasons: { file: string; season: Season; report: Report }[] = [];
  for (const file of input.seasons) {
    const report = reporter(file.file, issues);
    const season = parse(SeasonSchema, file, report);
    if (!season) continue;
    validateSeason(season, file.file, report);
    seasons.push({ file: file.file, season, report });
  }
  validateSeasonRegistry(seasons);
  const seasonIds = new Set(seasons.map((entry) => entry.season.id));

  const weeks: { file: string; week: Week; report: Report }[] = [];
  for (const file of input.weeks) {
    const report = reporter(file.file, issues);
    const version = input.promptVersion === undefined ? {} : { promptVersion: input.promptVersion };
    const week = parse(WeekSchema, file, report);
    if (week) {
      validateWeek(week, { file: file.file, seasonIds, report, earlierIds: earlierIds(week.id), ...version });
      weeks.push({ file: file.file, week, report });
      continue;
    }
    // Schema errors: run the content rules on the items that pass, so one CI pass shows more.
    const salvage = salvageWeek(file.data);
    if (!salvage) {
      report("warning", "schema-partial", undefined, "The content rules (period, ids, references, sources, times) did not run because of the schema errors. Fix those first; CI runs the content rules on the next commit.");
      continue;
    }
    const shown = salvage.paths.slice(0, 5).join(", ") + (salvage.paths.length > 5 ? ` and ${salvage.paths.length - 5} more` : "");
    report("warning", "schema-partial", undefined, `The content rules skipped ${salvage.paths.length} item(s) that fail the schema (${shown}). Fix them; CI checks them on the next commit.`);
    const remapped: Report = (level, rule, path, message) =>
      report(level, rule, path === undefined ? undefined : salvage.remap(path), salvage.remap(message));
    validateWeek(salvage.week, {
      file: file.file,
      seasonIds,
      report: remapped,
      earlierIds: earlierIds(salvage.week.id),
      partial: { sections: salvage.sections, ids: salvage.ids },
      ...version,
    });
  }

  // Ids are reused across weeks for the same item (spec D4): its category should not change.
  const firstSeen = new Map<string, { category: string; file: string }>();
  for (const { file, week, report } of weeks) {
    const items = [
      ...week.events.map((item, i) => ({ id: item.id, category: item.category, path: `events[${i}].category` })),
      ...week.news.flatMap((item, i) => (item.category ? [{ id: item.id, category: item.category, path: `news[${i}].category` }] : [])),
    ];
    for (const item of items) {
      const seen = firstSeen.get(item.id);
      if (!seen) firstSeen.set(item.id, { category: item.category, file });
      else if (seen.category !== item.category) {
        report("warning", "category-changed", item.path, `${item.id} is "${item.category}" here but "${seen.category}" in ${seen.file}. A reused id should keep its category.`);
      }
    }
  }

  return sortIssues(issues);
}
