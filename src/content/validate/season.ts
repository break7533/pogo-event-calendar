/** Rules for season files and across the season registry (spec §8, §9). */
import { contrastRatio, TEXT_CONTRAST } from "../../lib/color/contrast.ts";
import { formatWindow, isWindowOrdered, resolveWindow, type TimeWindow } from "../../lib/time/index.ts";
import type { Season, SeasonTokens } from "../schema/index.ts";
import { baseName, DATE_SUFFIX_RE, type Report } from "./issues.ts";

// Token pairs used as text: [foreground, background].
export const TEXT_PAIRS: [keyof SeasonTokens, keyof SeasonTokens][] = [
  ["text", "background"],
  ["text", "surface"],
  ["primary", "surface"],
  // W8: the site sets text on the light tints (section bands, chips).
  ["text", "secondary"],
  ["text", "accent"],
];

/** The site's ink and muted ink (src/theme/tokens.css), which sit on the season's tints (W8). */
const SITE_TEXT: [string, string][] = [
  ["ink", "#1D1C1A"],
  ["muted", "#57544E"],
];

const span = (season: Season): TimeWindow => ({ start: season.startsAt, end: season.endsAt });

export function validateSeason(season: Season, file: string, report: Report): void {
  const expectedName = `${season.id}.json`;
  if (baseName(file) !== expectedName) {
    report("error", "filename-id", undefined, `File name "${baseName(file)}" does not match id "${season.id}". Rename it to "${expectedName}".`);
  }
  if (DATE_SUFFIX_RE.test(season.id)) {
    report("error", "season-id", "id", `Season id "${season.id}" ends with a date. Season ids are the kebab-case name only.`);
  }
  if (isWindowOrdered(span(season)) === false) {
    report("error", "window-order", "endsAt", `${season.id} ends before it starts (${formatWindow(span(season), { year: true }).text}).`);
  }

  const sourcesById = new Map(season.sources.map((source) => [source.id, source]));
  season.sourceIds.forEach((id, i) => {
    if (!sourcesById.has(id)) report("error", "ref-unresolved", `sourceIds[${i}]`, `"${id}" does not match any source in this file.`);
  });
  if (season.sourceIds.length === 0) {
    report("error", "missing-source", "sourceIds", `${season.id} cites no source.`);
  }
  if (season.verification === "official" && !season.sourceIds.some((id) => sourcesById.get(id)?.type === "official")) {
    report("error", "official-source", "verification", `${season.id} is marked official but cites no official source.`);
  }

  if (season.theme) {
    const palettes: [string, SeasonTokens | undefined][] = [
      ["light", season.theme.light],
      ["dark", season.theme.dark],
    ];
    for (const [name, tokens] of palettes) {
      if (!tokens) continue;
      for (const [foreground, background] of TEXT_PAIRS) {
        const ratio = contrastRatio(tokens[foreground], tokens[background]);
        if (ratio < TEXT_CONTRAST) {
          report("error", "theme-contrast", `theme.${name}.${foreground}`, `${name} ${foreground} ${tokens[foreground]} on ${background} ${tokens[background]} has contrast ${ratio.toFixed(2)}:1; text needs at least ${TEXT_CONTRAST}:1.`);
        }
      }
      // The header band is the primary color with white or ink text (whichever reads better).
      const onPrimary = Math.max(contrastRatio("#FFFFFF", tokens.primary), contrastRatio("#1D1C1A", tokens.primary));
      if (onPrimary < TEXT_CONTRAST) {
        report("error", "theme-contrast", `theme.${name}.primary`, `${name} primary ${tokens.primary} has contrast ${onPrimary.toFixed(2)}:1 with both white and dark text; the header band needs at least ${TEXT_CONTRAST}:1.`);
      }
      // The site's own text colors on the page background (secondary) and the sand band (accent).
      for (const background of ["secondary", "accent"] as const) {
        for (const [label, color] of SITE_TEXT) {
          const ratio = contrastRatio(color, tokens[background]);
          if (ratio < TEXT_CONTRAST) {
            report("error", "theme-contrast", `theme.${name}.${background}`, `${name} ${background} ${tokens[background]} under the site's ${label} text ${color} has contrast ${ratio.toFixed(2)}:1; the page background needs at least ${TEXT_CONTRAST}:1.`);
          }
        }
      }
    }
  }
}

/** Seasons must not overlap in time (compared on the wall clock; unknown bounds are open). */
export function validateSeasonRegistry(seasons: { file: string; season: Season; report: Report }[]): void {
  const spans = seasons.map((entry) => {
    const { start, end } = resolveWindow(span(entry.season), "Etc/UTC");
    return { ...entry, start: start ?? -Infinity, end: end ?? Infinity };
  });
  for (const [i, a] of spans.entries()) {
    for (const b of spans.slice(i + 1)) {
      if (a.start < b.end && b.start < a.end) {
        b.report("error", "season-overlap", undefined, `${b.season.id} (${formatWindow(span(b.season), { year: true }).text}) overlaps ${a.season.id} (${formatWindow(span(a.season), { year: true }).text}) in ${a.file}.`);
      }
    }
  }
}
