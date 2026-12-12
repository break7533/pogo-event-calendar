/**
 * PR report (spec §10): guard verdict, validation, link check, and a readable preview of each
 * changed week, compared with the previous week. Posted as one sticky PR comment.
 */
import { getCategory } from "../content/categories.ts";
import { compareWeeks, newsMovedTo, type WeekComparison } from "../content/identity.ts";
import { COVERAGE_AREAS, type Week } from "../content/schema/index.ts";
import type { Issue } from "../content/validate/index.ts";
import { addDays, endEdge, formatPeriod, formatTimePoint, formatWindow, startEdge, type TimeWindow } from "../lib/time/index.ts";
import { mergeLine, type MergeDecision } from "./automerge.ts";
import type { FileChange, Verdict } from "./guard.ts";
import { NEWS_DAYS } from "./leekduck.ts";
import type { LinkResult } from "./links.ts";

/** Marks the sticky comment so later runs update it instead of adding a new one. */
export const REPORT_MARKER = "<!-- go-field-guide-pr-report -->";

export type WeekSection = {
  file: string;
  /** Null when the file does not pass the schema. */
  week: Week | null;
  issues: Issue[];
  /** Null when links were not checked. */
  links: LinkResult[] | null;
  previous?: { file: string; week: Week };
  /** Season ids with a file in content/seasons/ on the base branch (S3: known vs new). */
  knownSeasonIds?: readonly string[];
};

export type ReportInput = {
  verdict: Verdict;
  changes: FileChange[];
  weeks: WeekSection[];
  /** Validation issues for other changed content files (seasons, deleted weeks…). */
  otherIssues: Issue[];
  otherLinks: { file: string; links: LinkResult[] }[];
  /** PR head commit this report checked; the fixer task compares it with the PR's latest commit. */
  headSha?: string;
  /** S2: whether the automerge job will merge this PR, and what blocks it. */
  merge?: MergeDecision;
};

const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const when = (window: TimeWindow) => formatWindow(window).text;

function issueLines(issues: Issue[]): string[] {
  return issues.map((issue) => `- **${issue.level}** \`${issue.rule}\`${issue.path ? ` at \`${issue.path}\`` : ""}: ${issue.message}`);
}

function validationLine(issues: Issue[]): string {
  const errors = issues.filter((issue) => issue.level === "error").length;
  const warnings = issues.length - errors;
  return errors > 0
    ? `**Validation:** failed (${count(errors, "error")}, ${count(warnings, "warning")})`
    : `**Validation:** passed (${count(warnings, "warning")})`;
}

function linksLine(links: LinkResult[] | null): string {
  if (links === null) return "**Links:** not checked";
  const broken = links.filter((link) => link.outcome === "broken").length;
  const warnings = links.filter((link) => link.outcome === "warning").length;
  return `**Links:** ${links.length} checked: ${links.length - broken - warnings} ok, ${broken} broken, ${count(warnings, "warning")}`;
}

/** " · known" / " · new: proposed in a season-proposal PR when this week is merged" (S3). */
function seasonState(id: string, known: readonly string[] | undefined): string {
  if (!known) return "";
  return known.includes(id) ? " · known" : " · new: proposed in a season-proposal PR when this week is merged";
}

function linkProblems(links: LinkResult[] | null, labels: Map<string, string>): string[] {
  const problems = (links ?? []).filter((link) => link.outcome !== "ok");
  if (problems.length === 0) return [];
  return [
    "| Source | URL | Result |",
    "|---|---|---|",
    ...problems.map((link) => `| ${cell(labels.get(link.url) ?? "")} | ${cell(link.url)} | **${link.outcome}**: ${cell(link.detail)} |`),
  ];
}

function comparisonLines(week: Week, previous: { file: string; week: Week }): string[] {
  const { events, news } = compareWeeks(previous.week, week);
  const periodStart = startEdge({ kind: "date", on: week.startsOn }, "Etc/UTC") ?? 0;
  // News leaves out what starts after NEWS_END (prompts/weekly-task.md), except GO Tour and GO Fest.
  const newsEnd = endEdge({ kind: "date", on: addDays(week.endsOn, NEWS_DAYS) }, "Etc/UTC") ?? Infinity;
  const describe = (
    label: string,
    comparison: WeekComparison,
    titles: Map<string, string>,
    previousWindows: Map<string, TimeWindow>,
    movedTo: (id: string) => string | null = () => null,
    afterNewsWindow: (id: string) => boolean = () => false,
  ) => {
    const fresh = comparison.current.filter((match) => match.status === "new").map((match) => titles.get(match.id) ?? match.id);
    const renamed = comparison.current
      .filter((match) => match.matchedBy === "identity")
      .map((match) => `${titles.get(match.id) ?? match.id} (id was \`${match.previousId}\`)`);
    const moved = comparison.missing.flatMap((id) => {
      const where = movedTo(id);
      return where ? [`\`${id}\` → ${where}`] : [];
    });
    const gone = comparison.missing
      .filter((id) => movedTo(id) === null)
      .map((id) => {
        const window = previousWindows.get(id);
        const end = window ? endEdge(window.end, "Etc/UTC") : null;
        if (end !== null && end <= periodStart) return `\`${id}\` (ended)`;
        if (afterNewsWindow(id)) return `\`${id}\` (starts after the news window)`;
        return `\`${id}\` (**still running or upcoming: omitted?**)`;
      });
    const continuing = comparison.current.length - fresh.length;
    return [
      `- **${label}:** ${fresh.length} new, ${continuing} continuing, ${moved.length ? `${moved.length} moved, ` : ""}${gone.length} not carried over.`,
      ...(fresh.length ? [`  - New: ${fresh.join(" · ")}`] : []),
      ...(renamed.length ? [`  - Matched by identity, not id: ${renamed.join(" · ")}`] : []),
      ...(moved.length ? [`  - Now an event or rotation pool: ${moved.join(" · ")}`] : []),
      ...(gone.length ? [`  - Not carried over: ${gone.join(" · ")}`] : []),
    ];
  };
  const previousNews = new Map(previous.week.news.map((item) => [item.id, item]));
  const newsMoved = (id: string) => {
    const item = previousNews.get(id);
    return item ? newsMovedTo(item, week) : null;
  };
  const newsLater = (id: string) => {
    const item = previousNews.get(id);
    if (!item || item.category === "go-tour") return false;
    const start = startEdge(item.occurs.start, "Etc/UTC");
    return start !== null && start > newsEnd;
  };
  return [
    `#### Compared with ${previous.week.id} (\`${previous.file}\`)`,
    ...describe("Events", events, new Map(week.events.map((event) => [event.id, event.title])), new Map(previous.week.events.map((event) => [event.id, event.window]))),
    ...describe("News", news, new Map(week.news.map((item) => [item.id, item.title])), new Map(previous.week.news.map((item) => [item.id, item.occurs])), newsMoved, newsLater),
  ];
}

function weekLines(section: WeekSection): string[] {
  const { week } = section;
  if (!week) {
    return [`### \`${section.file}\``, validationLine(section.issues), "", ...issueLines(section.issues)];
  }

  const labels = new Map(week.sources.map((source) => [source.url, `${source.id} · ${source.name}`]));
  const verification = new Map<string, number>();
  for (const item of [...week.events, ...week.rotations, ...week.news]) {
    verification.set(item.verification, (verification.get(item.verification) ?? 0) + 1);
  }
  const status = (() => {
    if (!section.previous) return new Map<string, string>();
    const { events } = compareWeeks(section.previous.week, week);
    return new Map(events.current.map((match) => [match.id, match.status]));
  })();

  const lines = [
    `### Week ${formatPeriod(week.startsOn, week.endsOn, { compact: true })} · ${week.title}`,
    `\`${section.file}\` · ${week.contentStatus} · prompt \`${week.promptVersion}\``,
    "",
    `${validationLine(section.issues)} · ${linksLine(section.links)}`,
  ];
  if (section.issues.length > 0) lines.push("", "#### Validation", ...issueLines(section.issues));
  const problems = linkProblems(section.links, labels);
  if (problems.length > 0) lines.push("", "#### Links needing attention", ...problems);

  lines.push(
    "",
    "#### Overview",
    `> ${cell(week.intro)}`,
    "",
    `- ${count(week.events.length, "event")} · ${count(week.rotations.length, "rotation")} · ${week.news.length} news · ${count(week.deadlines.length, "deadline")} · ${count(week.sources.length, "source")}`,
    `- Verification: ${[...verification].map(([level, n]) => `${level} ${n}`).join(" · ") || "none"}`,
    `- Season: \`${week.season.status}\`${week.season.detected?.length ? `, detected ${week.season.detected.map((season) => `${season.name} (\`${season.id}\`${season.startsAt && season.endsAt ? `, ${when({ start: season.startsAt, end: season.endsAt })}` : ""})${seasonState(season.id, section.knownSeasonIds)}`).join(", ")}` : ""}`,
    `- Highlights: ${week.highlights.map((item) => `${item.rank}. ${item.title}`).join(" · ")}`,
  );
  if (section.previous) lines.push("", ...comparisonLines(week, section.previous));

  const coverage = week.validationSummary.coverage;
  lines.push(
    "",
    "<details><summary>Coverage</summary>",
    "",
    "| Area | Answer |",
    "|---|---|",
    ...COVERAGE_AREAS.map((area) => `| ${area} | ${coverage[area] === "not-verified" ? "**not-verified**" : coverage[area]} |`),
    "",
    "</details>",
    "",
    "<details><summary>Events, rotations, news and deadlines</summary>",
    "",
    "| When | Event | Category | Verification | vs previous |",
    "|---|---|---|---|---|",
    ...week.events.map((event) => `| ${cell(when(event.window))} | ${cell(event.title)} | ${getCategory(event.category).label} | ${event.verification} | ${status.get(event.id) ?? "—"} |`),
    "",
    "| Rotation | Entries |",
    "|---|---|",
    ...week.rotations.map((rotation) => {
      const entries = rotation.entries.map((entry) => {
        const what = entry.pokemon?.map((pokemon) => pokemon.name).join(", ") ?? entry.leagues?.join(", ") ?? entry.label ?? "";
        return `${what} (${when(entry.window)})`;
      });
      return `| ${cell(rotation.title)} | ${cell(entries.join("<br>"))} |`;
    }),
    "",
    "| When | News | Confirmation |",
    "|---|---|---|",
    ...week.news.map((item) => `| ${cell(when(item.occurs))} | ${cell(item.title)} | ${item.confirmation} |`),
    "",
    "| When | Deadline |",
    "|---|---|",
    ...week.deadlines.map((deadline) => `| ${cell(formatTimePoint(deadline.at).text)} | ${cell(deadline.label)} |`),
    "",
    "</details>",
  );

  const notes = [
    ...week.validationSummary.unresolved.map((text) => `- Unresolved: ${text}`),
    ...week.validationSummary.warnings.map((text) => `- Model warning: ${text}`),
  ];
  if (notes.length > 0) lines.push("", "#### Notes from the file", ...notes);
  return lines;
}

export function renderReport(input: ReportInput): string {
  const { verdict } = input;
  const lines = [
    REPORT_MARKER,
    "## PR report",
    "",
    ...(input.headSha ? [`Checked commit \`${input.headSha}\`.`, ""] : []),
    verdict.label === "weekly-auto"
      ? `**Guard:** \`weekly-auto\` · ${verdict.reasons.join(" ")}`
      : `**Guard:** \`manual\` (needs a human review and merge)`,
    ...(verdict.label === "manual" ? verdict.reasons.map((reason) => `- ${reason}`) : []),
    ...(input.merge && verdict.label === "weekly-auto" ? ["", mergeLine(input.merge)] : []),
    "",
    `<details><summary>Changed files (${input.changes.length})</summary>`,
    "",
    ...input.changes.map((change) => `- \`${change.status}\` ${change.path}`),
    "",
    "</details>",
  ];
  for (const section of input.weeks) lines.push("", "---", "", ...weekLines(section));
  if (input.otherIssues.length > 0) lines.push("", "---", "", "### Other content issues", ...issueLines(input.otherIssues));
  for (const other of input.otherLinks) {
    lines.push("", `### Links in \`${other.file}\``, linksLine(other.links), ...linkProblems(other.links, new Map()));
  }
  return `${lines.join("\n")}\n`;
}
