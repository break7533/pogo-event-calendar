/** Content validator (spec §8). Pure: takes parsed files, returns issues. CLI: scripts/validate-content.ts. */
import type { z } from "zod";
import { SeasonSchema, WeekSchema, type Season, type Week } from "../schema/index.ts";
import { formatPath, reporter, sortIssues, type ContentFile, type Issue, type Report } from "./issues.ts";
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

export function validateContent(input: ContentInput): Issue[] {
  const issues: Issue[] = [];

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
    const week = parse(WeekSchema, file, report);
    if (!week) continue;
    validateWeek(week, {
      file: file.file,
      seasonIds,
      report,
      ...(input.promptVersion === undefined ? {} : { promptVersion: input.promptVersion }),
    });
    weeks.push({ file: file.file, week, report });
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
