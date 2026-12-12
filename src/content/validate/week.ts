/** Rules for one week file (spec §8 "Validator"). Runs on schema-valid data: the whole file, or the items that pass the schema (salvage.ts). */
import {
  addDays,
  dayOfWeek,
  endEdge,
  formatTimePoint,
  formatWindow,
  isWindowOrdered,
  resolveWindow,
  startEdge,
  type TimePoint,
  type TimeWindow,
} from "../../lib/time/index.ts";
import type { CoverageArea, Rotation, Week } from "../schema/index.ts";
import { baseName, DATE_SUFFIX_RE, type Report } from "./issues.ts";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
// Fixed-offset zones at both ends of the world's offsets (UTC−12, UTC+14).
const EXTREME_ZONES = ["Etc/GMT+12", "Etc/GMT-14"] as const;
// A rotation whose first entry starts more than this after the period starts has a gap.
const ROTATION_GAP_MS = 12 * 3_600_000;
/** Rotation id slugs per kind; the id is `<slug>-<startsOn>`. */
const ROTATION_IDS = {
  raid: ["five-star-raids", "mega-raids", "shadow-raids"],
  "max-battle": ["max-battles"],
  "battle-league": ["go-battle-league"],
} as const satisfies Record<Rotation["kind"], readonly string[]>;
// Times in text: "5:00 p.m.", "2 pm", or a single-digit hour like "2:00" (24-hour times are "02:00").
const TWELVE_HOUR_RE = /\b\d{1,2}(?::\d{2})?\s?(?:a\.m\.|p\.m\.|am\b|pm\b)/i;
const SINGLE_DIGIT_HOUR_RE = /(?<![\d:])\d:\d{2}(?!\d)/;
// Keys whose string values are data, not text for readers.
const NON_PROSE_KEYS = new Set([
  "id", "refId", "refIds", "eventId", "windowId", "featuredEventIds", "sourceIds", "species", "form",
  "kind", "at", "on", "month", "from", "to", "zone", "url", "src", "sourceUrl", "artworkUrl",
  "generatedAt", "publishedAt", "checkedAt", "lastVerifiedAt", "announcedOn", "promptVersion",
  // Internal notes for editors, never shown on the site.
  "validationSummary",
]);
// Last URL path segments that mark an index or listing page, not an item's own page.
const LISTING_SEGMENTS = new Set(["events", "news", "calendar", "blog", "posts", "latest", "schedule", "articles"]);

export type WeekContext = {
  file: string;
  /** Season ids in content/seasons/. */
  seasonIds: ReadonlySet<string>;
  /** Contents of prompts/VERSION, when it exists. */
  promptVersion?: string;
  /** Item ids an earlier week file already uses: stable ids win over the naming rules (spec D4). */
  earlierIds?: ReadonlySet<string>;
  report: Report;
  /** Set when the file failed the schema and only its schema-valid items are checked (salvage.ts). */
  partial?: {
    /** Top-level lists that lost items. */
    sections: ReadonlySet<string>;
    /** Ids of the dropped items: references to them are not reported. */
    ids: ReadonlySet<string>;
  };
};

type Attested = { id: string; verification: string; sourceIds: string[] };

const day = (on: string): TimePoint => ({ kind: "date", on });

/** Whether a window overlaps the period for at least one viewer zone. Unknown bounds are open. */
function overlapsPeriod(window: TimeWindow, startsOn: string, endsOn: string): boolean {
  return EXTREME_ZONES.some((zone) => {
    const { start, end } = resolveWindow(window, zone);
    const periodStart = startEdge(day(startsOn), zone) ?? -Infinity;
    const periodEnd = endEdge(day(endsOn), zone) ?? Infinity;
    return (start ?? -Infinity) < periodEnd && (end ?? Infinity) > periodStart;
  });
}

/** When a news item starts relative to the end of the period, for every viewer zone. */
function newsTiming(start: TimePoint, endsOn: string): "after" | "during" | "unclear" {
  if (start.kind === "unknown") return "unclear";
  const checks = EXTREME_ZONES.map((zone) => {
    const periodEnd = endEdge(day(endsOn), zone) ?? 0;
    return { earliest: (startEdge(start, zone) ?? 0) - periodEnd, latest: (endEdge(start, zone) ?? 0) - periodEnd };
  });
  if (checks.every((check) => check.earliest >= 0)) return "after";
  if (checks.every((check) => check.latest <= 0)) return "during";
  return "unclear";
}

/** Expected id suffix from a start point: YYYY-MM-DD, or YYYY-MM when only the month is known. */
function startSuffix(point: TimePoint): string | null {
  switch (point.kind) {
    case "local":
    case "zoned":
      return point.at.slice(0, 10);
    case "date":
      return point.on;
    case "month":
      return point.month;
    case "unknown":
      return null;
  }
}

const words = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** Id words (3+ letters, before the date) that do not appear in the title. */
function slugWordsMissingFromTitle(id: string, title: string): string[] {
  const titleWords = words(title).filter((word) => word.length >= 3);
  return id
    .replace(DATE_SUFFIX_RE, "")
    .split("-")
    .filter((word) => word.length >= 3 && !/^\d+$/.test(word))
    .filter((word) => !titleWords.some((titleWord) => titleWord.startsWith(word) || word.startsWith(titleWord)));
}

// …and slugs ending in such a word: "spotlight-hour-schedule", "raid-calendar".
const LISTING_SUFFIX_RE = /-(?:schedule|schedules|calendar|events|news|list)$/;

function looksLikeListing(url: string): boolean {
  const segments = new URL(url).pathname.split("/").filter(Boolean);
  const last = segments.at(-1)?.toLowerCase();
  return last === undefined || LISTING_SEGMENTS.has(last) || LISTING_SUFFIX_RE.test(last);
}

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

export function validateWeek(week: Week, context: WeekContext): void {
  const { report } = context;
  const published = week.contentStatus === "published";

  // --- File and period -------------------------------------------------------------------------
  const expectedName = `${week.id}.json`;
  if (baseName(context.file) !== expectedName) {
    report("error", "filename-id", undefined, `File name "${baseName(context.file)}" does not match id "${week.id}". Rename it to "${expectedName}".`);
  }
  if (week.id !== week.startsOn) {
    report("error", "id-start", "id", `id "${week.id}" must equal startsOn "${week.startsOn}".`);
  }
  if (week.endsOn < week.startsOn) {
    report("error", "period-length", "endsOn", `endsOn ${week.endsOn} is before startsOn ${week.startsOn}.`);
  } else if (published) {
    const weekday = dayOfWeek(week.startsOn);
    if (weekday !== 0) {
      report("error", "period-sunday", "startsOn", `startsOn ${week.startsOn} is a ${WEEKDAYS[weekday]}. A published week starts on a Sunday.`);
    }
    const expectedEnd = addDays(week.startsOn, 7);
    if (week.endsOn !== expectedEnd) {
      report("error", "period-length", "endsOn", `endsOn is ${week.endsOn}; it must be ${expectedEnd} (startsOn + 7 days).`);
    }
  }
  if (published && context.promptVersion !== undefined && week.promptVersion !== context.promptVersion) {
    report("warning", "prompt-version", "promptVersion", `promptVersion "${week.promptVersion}" differs from prompts/VERSION "${context.promptVersion}". The file was written with another prompt version.`);
  }

  // --- Ids ---------------------------------------------------------------------------------------
  const idPaths = new Map<string, string[]>();
  const addId = (id: string, path: string) => idPaths.set(id, [...(idPaths.get(id) ?? []), path]);
  week.events.forEach((item, i) => addId(item.id, `events[${i}]`));
  week.rotations.forEach((item, i) => addId(item.id, `rotations[${i}]`));
  week.news.forEach((item, i) => addId(item.id, `news[${i}]`));
  week.deadlines.forEach((item, i) => addId(item.id, `deadlines[${i}]`));
  week.sources.forEach((item, i) => addId(item.id, `sources[${i}]`));
  week.season.detected?.forEach((item, i) => addId(item.id, `season.detected[${i}]`));
  for (const [id, paths] of idPaths) {
    if (paths.length > 1) {
      report("error", "duplicate-id", paths[1], `Id "${id}" is used ${paths.length} times (${paths.join(", ")}). Ids must be unique within a week.`);
    }
  }

  // --- References --------------------------------------------------------------------------------
  const eventIds = new Set(week.events.map((item) => item.id));
  const rotationIds = new Set(week.rotations.map((item) => item.id));
  const newsIds = new Set(week.news.map((item) => item.id));
  const sourcesById = new Map(week.sources.map((source) => [source.id, source]));
  const expectRef = (id: string, targets: ReadonlySet<string>[], what: string, path: string) => {
    if (!targets.some((target) => target.has(id)) && !context.partial?.ids.has(id)) {
      report("error", "ref-unresolved", path, `"${id}" does not match any ${what} in this week.`);
    }
  };
  week.highlights.forEach((item, i) => expectRef(item.refId, [eventIds, rotationIds], "event or rotation", `highlights[${i}].refId`));
  week.priorities.forEach((item, i) =>
    item.refIds.forEach((id, j) => expectRef(id, [eventIds, rotationIds, newsIds], "event, rotation or news item", `priorities[${i}].refIds[${j}]`)),
  );
  week.deadlines.forEach((item, i) => item.eventId && expectRef(item.eventId, [eventIds], "event", `deadlines[${i}].eventId`));
  week.news.forEach((item, i) => item.eventId && expectRef(item.eventId, [eventIds], "event", `news[${i}].eventId`));
  week.featuredEventIds.forEach((id, i) => expectRef(id, [eventIds], "event", `featuredEventIds[${i}]`));

  const sourceIdSet = new Set(sourcesById.keys());
  const expectSources = (ids: readonly string[] | undefined, path: string) =>
    ids?.forEach((id, j) => expectRef(id, [sourceIdSet], "source", `${path}.sourceIds[${j}]`));
  week.events.forEach((item, i) => expectSources(item.sourceIds, `events[${i}]`));
  week.rotations.forEach((item, i) => {
    expectSources(item.sourceIds, `rotations[${i}]`);
    item.entries.forEach((entry, j) => expectSources(entry.sourceIds, `rotations[${i}].entries[${j}]`));
  });
  week.news.forEach((item, i) => expectSources(item.sourceIds, `news[${i}]`));
  week.season.detected?.forEach((item, i) => expectSources(item.sourceIds, `season.detected[${i}]`));

  week.events.forEach((event, i) => {
    const windows = [event.window, ...(event.windows ?? [])];
    const windowIds = windows.flatMap((window) => (window.id ? [window.id] : []));
    const duplicates = windowIds.filter((id, index) => windowIds.indexOf(id) !== index);
    for (const id of new Set(duplicates)) {
      report("error", "duplicate-id", `events[${i}].windows`, `${event.id}: window id "${id}" is used more than once.`);
    }
    const known = new Set(windowIds);
    const what = `window of ${event.id}`;
    event.encounters?.forEach((item, j) => item.windowId && expectRef(item.windowId, [known], what, `events[${i}].encounters[${j}].windowId`));
    event.bonuses?.forEach((item, j) => item.windowId && expectRef(item.windowId, [known], what, `events[${i}].bonuses[${j}].windowId`));
    event.moves?.forEach((item, j) => item.windowId && expectRef(item.windowId, [known], what, `events[${i}].moves[${j}].windowId`));
  });

  // --- Time order and placement ------------------------------------------------------------------
  const expectOrdered = (window: TimeWindow, path: string, label: string) => {
    if (isWindowOrdered(window) === false) {
      report("error", "window-order", path, `${label} ends before it starts (${formatWindow(window).text}).`);
    }
  };
  week.events.forEach((event, i) => {
    expectOrdered(event.window, `events[${i}].window`, event.id);
    event.windows?.forEach((window, j) => expectOrdered(window, `events[${i}].windows[${j}]`, `${event.id} window "${window.id ?? j}"`));
    if (!overlapsPeriod(event.window, week.startsOn, week.endsOn)) {
      report("error", "event-outside-period", `events[${i}].window`, `${event.id} (${formatWindow(event.window).text}) does not overlap the period ${week.startsOn} – ${week.endsOn}. Move it to news or drop it.`);
    }
  });
  week.rotations.forEach((rotation, i) =>
    rotation.entries.forEach((entry, j) => {
      const path = `rotations[${i}].entries[${j}].window`;
      expectOrdered(entry.window, path, `${rotation.id} entry ${j}`);
      if (!overlapsPeriod(entry.window, week.startsOn, week.endsOn)) {
        const label = entry.label ?? entry.pokemon?.map((pokemon) => pokemon.name).join(", ") ?? `entry ${j}`;
        report("error", "rotation-outside-period", path, `${rotation.id}: "${label}" (${formatWindow(entry.window).text}) does not overlap the period ${week.startsOn} – ${week.endsOn}. Rotations list only pools active in the period; move a future pool to news.`);
      }
    }),
  );
  // One rotation per pool, with a fixed id, so the same pool has the same id every week.
  week.rotations.forEach((rotation, i) => {
    const allowed = ROTATION_IDS[rotation.kind].map((slug) => `${slug}-${week.startsOn}`);
    if (!allowed.includes(rotation.id)) {
      report("warning", "rotation-id", `rotations[${i}].id`, `Rotation id "${rotation.id}" should be ${allowed.map((id) => `"${id}"`).join(" or ")} (one rotation per pool). Rename it and update every reference.`);
    }
  });
  // A pool that only starts well after the period starts leaves its first days uncovered:
  // usually the previous pool (e.g. bosses "until Tuesday") is missing.
  week.rotations.forEach((rotation, i) => {
    const firstStart = (zone: string) => {
      const starts = rotation.entries.map((entry) => startEdge(entry.window.start, zone));
      return starts.length === 0 || starts.some((start) => start === null) ? null : Math.min(...(starts as number[]));
    };
    const late = EXTREME_ZONES.every((zone) => {
      const start = firstStart(zone);
      const periodStart = startEdge(day(week.startsOn), zone) ?? 0;
      return start !== null && start - periodStart > ROTATION_GAP_MS;
    });
    if (!late) return;
    const earliest = [...rotation.entries].sort(
      (a, b) => (startEdge(a.window.start, "Etc/UTC") ?? 0) - (startEdge(b.window.start, "Etc/UTC") ?? 0),
    )[0];
    const startText = earliest ? formatTimePoint(earliest.window.start).text : "";
    report("warning", "rotation-gap", `rotations[${i}].entries`, `${rotation.id}: the earliest entry starts ${startText}, so the pool active at the start of the period (${week.startsOn}) is missing. Add it as its own entry (e.g. bosses "until Tuesday").`);
  });
  week.news.forEach((item, i) => {
    expectOrdered(item.occurs, `news[${i}].occurs`, item.id);
    item.parts?.forEach((part, j) => expectOrdered(part.occurs, `news[${i}].parts[${j}].occurs`, `${item.id} part "${part.label}"`));
    const timing = newsTiming(item.occurs.start, week.endsOn);
    const startText = formatTimePoint(item.occurs.start).text;
    if (timing === "during") {
      report("error", "news-in-period", `news[${i}].occurs.start`, `${item.id} starts ${startText}, before the period ends (${week.endsOn}). Anything active during the period is an event.`);
    } else if (timing === "unclear" && item.occurs.start.kind !== "unknown") {
      report("warning", "news-in-period", `news[${i}].occurs.start`, `${item.id} starts ${startText}, which may fall inside the period. Use an exact date if one is known.`);
    }
  });
  week.season.detected?.forEach((season, i) => {
    if (season.startsAt && season.endsAt) {
      expectOrdered({ start: season.startsAt, end: season.endsAt }, `season.detected[${i}]`, season.id);
    }
  });

  // --- Sources and verification ------------------------------------------------------------------
  const checkAttestation = (item: Attested, path: string) => {
    if (published && item.sourceIds.length === 0) {
      report("error", "missing-source", `${path}.sourceIds`, `${item.id} cites no source. Published items need at least one.`);
    }
    const citesOfficial = item.sourceIds.some((id) => sourcesById.get(id)?.type === "official");
    if (item.verification === "official" && !citesOfficial) {
      report("error", "official-source", `${path}.verification`, `${item.id} is marked official but cites no official source.`);
    }
    if (citesOfficial && (item.verification === "single-source" || item.verification === "corroborated" || item.verification === "unverified")) {
      report("warning", "verification", `${path}.verification`, `${item.id} cites an official source but is marked ${item.verification}; use "official".`);
    }
    if (item.verification === "corroborated") {
      const hosts = new Set(item.sourceIds.flatMap((id) => {
        const source = sourcesById.get(id);
        return source ? [hostOf(source.url)] : [];
      }));
      if (hosts.size < 2) {
        report("warning", "verification", `${path}.verification`, `${item.id} is marked corroborated but cites ${hosts.size} site(s); corroborated needs two independent sites.`);
      }
    }
  };
  week.events.forEach((item, i) => checkAttestation(item, `events[${i}]`));
  week.news.forEach((item, i) => checkAttestation(item, `news[${i}]`));
  week.season.detected?.forEach((item, i) => checkAttestation(item, `season.detected[${i}]`));
  week.rotations.forEach((rotation, i) => {
    checkAttestation(rotation, `rotations[${i}]`);
    rotation.entries.forEach((entry, j) => {
      if (entry.verification === undefined && entry.sourceIds === undefined) return;
      const label = `${rotation.id} entry ${j}`;
      checkAttestation(
        { id: label, verification: entry.verification ?? rotation.verification, sourceIds: entry.sourceIds ?? rotation.sourceIds },
        `rotations[${i}].entries[${j}]`,
      );
    });
  });
  week.sources.forEach((source, i) => {
    if (looksLikeListing(source.url)) {
      report("warning", "listing-url", `sources[${i}].url`, `${source.id} (${source.url}) looks like a home, index or listing page. Cite the item's own page.`);
    }
  });

  // --- Season ------------------------------------------------------------------------------------
  const { season } = week;
  const detectedIds = new Set(season.detected?.map((item) => item.id) ?? []);
  const seasonRef = (id: string | null | undefined, field: string, targets: ReadonlySet<string>, where: string) => {
    if (id && !targets.has(id)) report("error", "season-ref", `season.${field}`, `${field} "${id}" is not ${where}.`);
  };
  if (season.status === "known") {
    if (season.currentSeasonId === null) {
      report("error", "season-ref", "season.currentSeasonId", `status is "known" but currentSeasonId is null. Use status "missing" when no season applies.`);
    }
    const where = `in content/seasons/. Use status "proposal-required" for a new season`;
    seasonRef(season.currentSeasonId, "currentSeasonId", context.seasonIds, where);
    seasonRef(season.upcomingSeasonId, "upcomingSeasonId", context.seasonIds, where);
  } else if (season.status === "proposal-required") {
    if (detectedIds.size === 0) {
      report("error", "season-ref", "season.detected", `status is "proposal-required" but no season is listed in detected[].`);
    }
    seasonRef(season.currentSeasonId, "currentSeasonId", detectedIds, "listed in season.detected[]");
    seasonRef(season.upcomingSeasonId, "upcomingSeasonId", detectedIds, "listed in season.detected[]");
  } else if (season.currentSeasonId !== null) {
    report("error", "season-ref", "season.currentSeasonId", `status is "missing" but currentSeasonId is "${season.currentSeasonId}". Set it to null or change the status.`);
  }
  season.detected?.forEach((item, i) => {
    if (DATE_SUFFIX_RE.test(item.id)) {
      report("error", "season-id", `season.detected[${i}].id`, `Season id "${item.id}" ends with a date. Season ids are the kebab-case name only ("${item.id.replace(DATE_SUFFIX_RE, "")}").`);
    }
  });

  // --- Editorial ---------------------------------------------------------------------------------
  const dropped = (...sections: string[]) => sections.some((section) => context.partial?.sections.has(section));
  const ranks = week.highlights.map((item) => item.rank).sort();
  if (ranks.join(",") !== "1,2,3" && !dropped("highlights")) {
    report("error", "highlights", "highlights", `Expected exactly 3 highlights ranked 1, 2, 3; found ${week.highlights.length} (ranks ${ranks.join(", ") || "none"}).`);
  }
  const priorityRanks = week.priorities.map((item) => item.rank).sort((a, b) => a - b);
  if (priorityRanks.some((rank, index) => rank !== index + 1) && !dropped("priorities")) {
    report("warning", "priorities", "priorities", `Priority ranks should run 1…${priorityRanks.length} without gaps or repeats; found ${priorityRanks.join(", ")}.`);
  }

  // --- Coverage answers vs items (warnings) ------------------------------------------------------
  const inPeriod = (window: TimeWindow) => overlapsPeriod(window, week.startsOn, week.endsOn);
  const activeEvents = week.events.filter((event) => inPeriod(event.window));
  const hasEvent = (...categories: string[]) => activeEvents.some((event) => categories.includes(event.category));
  const activeEntries = (kind: string) =>
    week.rotations.filter((rotation) => rotation.kind === kind).flatMap((rotation) => rotation.entries.filter((entry) => inPeriod(entry.window)));
  const raidPokemon = activeEntries("raid").flatMap((entry) => entry.pokemon ?? []);
  // Areas with a clear matching item; "research" has none and is not checked.
  const evidence: Partial<Record<CoverageArea, boolean>> = {
    "community-day": hasEvent("community-day", "community-day-classic"),
    "spotlight-hour": hasEvent("spotlight-hour"),
    "raid-hour": hasEvent("raid-hour"),
    "raid-day": hasEvent("raid-day"),
    "hatch-day": hasEvent("hatch-day"),
    "max-monday": hasEvent("max-battles"),
    "five-star-raids": raidPokemon.some((pokemon) => pokemon.variant !== "mega" && pokemon.variant !== "shadow"),
    "mega-raids": raidPokemon.some((pokemon) => pokemon.variant === "mega"),
    "shadow-raids": raidPokemon.some((pokemon) => pokemon.variant === "shadow"),
    "max-battles": activeEntries("max-battle").length > 0 || hasEvent("max-battles"),
    "go-battle-league": activeEntries("battle-league").length > 0 || hasEvent("go-battle-league"),
    "go-pass": activeEvents.some((event) => event.category === "go-pass" || event.pass !== undefined),
    "limited-events": hasEvent("event", "seasonal-event", "go-tour"),
    deadlines: week.deadlines.length > 0,
    news: week.news.length > 0,
    season: (week.season.detected?.length ?? 0) > 0 || week.season.currentSeasonId !== null,
  };
  for (const [area, found] of Object.entries(evidence) as [CoverageArea, boolean][]) {
    const answer = week.validationSummary.coverage[area];
    const path = `validationSummary.coverage.${area}`;
    if (answer === "included" && !found && !dropped("events", "rotations", "news", "deadlines")) {
      report("warning", "coverage-mismatch", path, `Coverage says "${area}" is included, but no matching item is active in the period. Add the item or change the answer.`);
    } else if (answer === "none-announced" && found) {
      report("warning", "coverage-mismatch", path, `Coverage says "${area}" has none announced, but the week has a matching item. Change the answer to "included".`);
    }
  }

  // --- Naming (warnings) -------------------------------------------------------------------------
  const checkName = (item: { id: string; title: string }, start: TimePoint, path: string) => {
    // An id an earlier week already used stays, even when the title or start changed since.
    if (context.earlierIds?.has(item.id)) return;
    const missing = slugWordsMissingFromTitle(item.id, item.title);
    if (missing.length > 0) {
      report("warning", "slug-title", `${path}.id`, `${item.id}: id word(s) ${missing.map((word) => `"${word}"`).join(", ")} do not appear in the title "${item.title}".`);
    }
    const expected = startSuffix(start);
    const actual = DATE_SUFFIX_RE.exec(item.id)?.[1];
    if (expected !== null && actual !== expected) {
      report("warning", "id-date", `${path}.id`, actual
        ? `${item.id}: id ends with ${actual} but the item starts ${expected}.`
        : `${item.id}: id should end with its start date (-${expected}).`);
    }
  };
  week.events.forEach((item, i) => checkName(item, item.window.start, `events[${i}]`));
  week.news.forEach((item, i) => checkName(item, item.occurs.start, `news[${i}]`));

  // --- Times written in text (warnings) ----------------------------------------------------------
  // The site shows 24-hour times with two-digit hours; prose should match ("14:00–17:00").
  const visit = (value: unknown, path: string) => {
    if (typeof value === "string") {
      const found = value.match(TWELVE_HOUR_RE) ?? value.match(SINGLE_DIGIT_HOUR_RE);
      if (found) {
        report("warning", "prose-time", path, `"${found[0].trim()}" in text: write times as 24-hour with two-digit hours ("14:00–17:00", "09:00").`);
      }
      return;
    }
    if (Array.isArray(value)) value.forEach((item, i) => visit(item, `${path}[${i}]`));
    else if (value && typeof value === "object") {
      for (const [key, item] of Object.entries(value)) {
        if (!NON_PROSE_KEYS.has(key)) visit(item, path ? `${path}.${key}` : key);
      }
    }
  };
  visit(week, "");
}
