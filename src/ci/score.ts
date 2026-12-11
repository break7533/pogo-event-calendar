/**
 * Scorecard for comparing research runs of the same week (prompt tuning, C4). Counts what the
 * validator finds, how many items and official sources there are, and which known items appear.
 * Known-item matching is a regex over the whole file: a hit means "mentioned", not "modelled right".
 */
import { validateContent } from "../content/validate/index.ts";

export type KnownItem = { label: string; pattern: string };

export type Score = {
  errors: number;
  warnings: number;
  events: number;
  rotations: number;
  news: number;
  deadlines: number;
  sources: number;
  officialSources: number;
  items: number;
  officialItems: number;
  notVerified: number;
  known: { found: number; total: number; missing: string[] };
};

type Loose = Record<string, unknown>;
const list = (value: unknown): Loose[] => (Array.isArray(value) ? (value as Loose[]) : []);

export function scoreWeek(data: unknown, known: readonly KnownItem[]): Score {
  const week = (data && typeof data === "object" ? data : {}) as Loose;
  const issues = validateContent({ weeks: [{ file: `content/weeks/${String(week.id)}.json`, data }], seasons: [] });
  const items = [...list(week.events), ...list(week.rotations), ...list(week.news)];
  const sources = list(week.sources);
  const coverage = ((week.validationSummary as Loose | undefined)?.coverage ?? {}) as Record<string, unknown>;
  const text = JSON.stringify(data);
  const missing = known.filter((item) => !new RegExp(item.pattern, "i").test(text)).map((item) => item.label);
  return {
    errors: issues.filter((issue) => issue.level === "error").length,
    warnings: issues.filter((issue) => issue.level === "warning").length,
    events: list(week.events).length,
    rotations: list(week.rotations).length,
    news: list(week.news).length,
    deadlines: list(week.deadlines).length,
    sources: sources.length,
    officialSources: sources.filter((source) => source.type === "official").length,
    items: items.length,
    officialItems: items.filter((item) => item.verification === "official").length,
    notVerified: Object.values(coverage).filter((answer) => answer === "not-verified").length,
    known: { found: known.length - missing.length, total: known.length, missing },
  };
}

/** Markdown table: one row per run. */
export function renderScores(rows: { name: string; score: Score }[]): string {
  const header = "| Run | Errors | Warnings | Events | Rotations | News | Deadlines | Official sources | Official items | Not verified | Known items |";
  const lines = rows.map(({ name, score: s }) =>
    `| ${name} | ${s.errors} | ${s.warnings} | ${s.events} | ${s.rotations} | ${s.news} | ${s.deadlines} | ${s.officialSources}/${s.sources} | ${s.officialItems}/${s.items} | ${s.notVerified} | ${s.known.found}/${s.known.total} |`,
  );
  const missing = rows.filter(({ score }) => score.known.missing.length > 0).map(({ name, score }) => `- **${name}** misses: ${score.known.missing.join(", ")}`);
  return [header, "|---|---|---|---|---|---|---|---|---|---|---|", ...lines, ...(missing.length ? ["", ...missing] : [])].join("\n");
}
