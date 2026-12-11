/**
 * Season proposals (spec §9, S3). The research task reports the current and any announced next
 * season in every week file (`season.detected[]`, with a `themeProposal`). A season with no file
 * in content/seasons/ is "new": CI turns the proposal into a season file and opens a PR for a
 * human to review. Never merged automatically.
 */
import { SeasonSchema, type DetectedSeason, type Season, type Week } from "../content/schema/index.ts";
import { TEXT_PAIRS } from "../content/validate/season.ts";
import { contrastRatio, TEXT_CONTRAST } from "../lib/color/contrast.ts";
import { formatDate, formatWindow } from "../lib/time/index.ts";

export type DetectedStatus = { season: DetectedSeason; status: "known" | "new" };

/** Every season the week detected, once each, marked known (has a file) or new. */
export function detectSeasons(week: Week, knownIds: ReadonlySet<string>): DetectedStatus[] {
  const seen = new Set<string>();
  return (week.season.detected ?? []).flatMap((season) => {
    if (seen.has(season.id)) return [];
    seen.add(season.id);
    return [{ season, status: knownIds.has(season.id) ? ("known" as const) : ("new" as const) }];
  });
}

/** The season file for a detected season: its facts, its cited sources, the proposed palette. */
export function buildSeasonFile(detected: DetectedSeason, week: Week): Season {
  const sources = week.sources.filter((source) => detected.sourceIds.includes(source.id));
  const proposal = detected.themeProposal;
  const parsed = SeasonSchema.parse({
    schemaVersion: 1,
    id: detected.id,
    name: detected.name,
    startsAt: detected.startsAt ?? { kind: "unknown" },
    endsAt: detected.endsAt ?? { kind: "unknown" },
    verification: detected.verification,
    sourceIds: sources.map((source) => source.id),
    ...(detected.caveats?.length ? { caveats: detected.caveats } : {}),
    ...(detected.unknowns?.length ? { unknowns: detected.unknowns } : {}),
    ...(detected.bonuses?.length ? { bonuses: detected.bonuses } : {}),
    sources,
    ...(proposal ? { theme: { version: 1, light: proposal.light, contrastNotes: proposal.rationale } } : {}),
  });
  // Identity and dates first, for the reviewer reading the file.
  const { schemaVersion, id, name, startsAt, endsAt, ...rest } = parsed;
  return { schemaVersion, id, name, startsAt, endsAt, ...rest };
}

/** The proposal PR body: where it came from, dates, sources, the palette checked like CI does. */
export function proposalBody(season: Season, detected: DetectedSeason, week: Week): string {
  const lines = [
    `## Season proposal: ${season.name}`,
    "",
    `Proposed by CI from the season the weekly research task detected in the week of ${formatDate(week.id, { weekday: "none", month: "long", year: true })} (\`content/weeks/${week.id}.json\`). **Never merged automatically:** review the dates, sources and palette, edit this branch if needed, then merge.`,
    "",
    `- **Dates:** ${formatWindow({ start: season.startsAt, end: season.endsAt }, { year: true }).text}`,
    `- **Verification:** ${season.verification}`,
    ...season.sources.map((source) => `- **Source:** [${source.name}](${source.url}) (${source.type})`),
    ...(detected.themeProposal?.artworkUrl ? [`- **Official art:** ${detected.themeProposal.artworkUrl}`] : []),
  ];
  const light = season.theme?.light;
  if (light) {
    lines.push("", "### Palette (light)", "", "| Role | Color |", "|---|---|");
    for (const [role, hex] of Object.entries(light)) lines.push(`| ${role} | \`${hex}\` |`);
    lines.push("", "| Text pair | Contrast | Result |", "|---|---|---|");
    for (const [foreground, background] of TEXT_PAIRS) {
      const ratio = contrastRatio(light[foreground], light[background]);
      lines.push(`| ${foreground} on ${background} | ${ratio.toFixed(2)}:1 | ${ratio >= TEXT_CONTRAST ? "pass" : `**fail** (needs ${TEXT_CONTRAST}:1)`} |`);
    }
    if (season.theme?.contrastNotes) lines.push("", `**Rationale:** ${season.theme.contrastNotes}`);
  } else {
    lines.push("", "No palette was proposed: the site stays neutral for this season until `theme` is added.");
  }
  lines.push(
    "",
    "### Before merging",
    "- [ ] Dates and bonuses match the official season page",
    "- [ ] The palette fits the season's artwork (it is an interpretation, not official colors)",
    "- [ ] Optional: add `features` and `hemisphereNotes`",
    "",
    "Once merged, the site uses this palette from the season's start (immediately if it has started).",
  );
  return lines.join("\n");
}
