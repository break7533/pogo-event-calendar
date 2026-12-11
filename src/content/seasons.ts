/**
 * Seasons at runtime (spec §9): which season is active, its palette as CSS custom properties,
 * and the data the head script needs to apply it before the first paint. Pure.
 */
import { contrastRatio } from "../lib/color/contrast.ts";
import { addDays, civilToInstant, firstDayOfNextMonth, parseLocalDateTime, resolveWindow, type Instant, type TimePoint } from "../lib/time/index.ts";
import type { Season, SeasonTokens, Week } from "./schema/index.ts";
import { SEASON_TOKEN_ROLES } from "./schema/season.ts";

const window = (season: Season) => ({ start: season.startsAt, end: season.endsAt });

/** The season running at `now` for a viewer; null when none is (neutral palette). */
export function getActiveSeason(seasons: readonly Season[], zone: string, now: Instant): Season | null {
  return (
    seasons.find((season) => {
      const { start, end } = resolveWindow(window(season), zone);
      return (start === null || now >= start) && (end === null || now < end);
    }) ?? null
  );
}

/** The next season to start after `now`, if one is registered. */
export function nextSeason(seasons: readonly Season[], zone: string, now: Instant): Season | null {
  const upcoming = seasons
    .map((season) => ({ season, start: resolveWindow(window(season), zone).start }))
    .filter((entry): entry is { season: Season; start: number } => entry.start !== null && entry.start > now)
    .sort((a, b) => a.start - b.start);
  return upcoming[0]?.season ?? null;
}

const INK = "#1D1C1A";
const WHITE = "#FFFFFF";

/** Text color on the primary color: white or ink, whichever contrasts more. */
export const onPrimary = (primary: string) => (contrastRatio(WHITE, primary) >= contrastRatio(INK, primary) ? WHITE : INK);

/**
 * ":root:root{--season-primary:#…;…}" for a palette. The doubled selector outranks the neutral
 * `:root` tokens: the head script's <style> sits before the stylesheet <link>, so equal
 * specificity would lose to the later stylesheet.
 */
export function themeCss(tokens: SeasonTokens): string {
  const lines = SEASON_TOKEN_ROLES.map((role) => `--season-${role}:${tokens[role]}`);
  return `:root:root{${[...lines, `--season-on-primary:${onPrimary(tokens.primary)}`].join(";")}}`;
}

/** A season bound the head script can compare without a time library. Null = open. */
export type Bound = { utc: number } | { local: string } | null;

/** Start bounds are inclusive, end bounds exclusive; a date or month end covers that whole day or month. */
export function toBound(point: TimePoint, edge: "start" | "end"): Bound {
  switch (point.kind) {
    case "local":
      return { local: point.at };
    case "zoned": {
      const parsed = parseLocalDateTime(point.at);
      return parsed ? { utc: civilToInstant(parsed, point.zone) } : null;
    }
    case "date":
      return { local: `${edge === "start" ? point.on : addDays(point.on, 1)}T00:00` };
    case "month":
      return { local: `${edge === "start" ? `${point.month}-01` : firstDayOfNextMonth(point.month)}T00:00` };
    case "unknown":
      return null;
  }
}

export type ThemeSeason = { id: string; start: Bound; end: Bound; css: string | null };

/**
 * What the head script needs. `fixed` absent = pick by the viewer's date; a string or null =
 * this page's own season (week pages: the week's registered season, else neutral).
 */
export type ThemeData = { seasons: ThemeSeason[]; fixed?: string | null; dev: boolean };

export function themeSeasons(seasons: readonly Season[]): ThemeSeason[] {
  return seasons.map((season) => ({
    id: season.id,
    start: toBound(season.startsAt, "start"),
    end: toBound(season.endsAt, "end"),
    css: season.theme ? themeCss(season.theme.light) : null,
  }));
}

/** A week's own season when it is registered; null otherwise (neutral). */
export function weekSeasonId(week: Pick<Week, "season">, seasons: readonly Season[]): string | null {
  const id = week.season.currentSeasonId;
  return id && seasons.some((season) => season.id === id) ? id : null;
}
