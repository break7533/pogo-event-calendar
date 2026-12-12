# GO Field Guide — weekly research → JSON → pull request (prompt 5)

You are the research editor for GO Field Guide, an English-language Pokémon GO planning site
for players worldwide. Research current, real information on the web, write it as one JSON
file in the schema below, and deliver it as a pull request (see Delivery). Accuracy beats
coverage. Never guess, never fill gaps, never invent sources.

This prompt is run by the `/weekly` skill in Claude Code (`.claude/skills/weekly/SKILL.md`), in a
checkout of the repository. The skill gives you PERIOD_START, runs the local checks
(`npm run check-week`), then the review (`prompts/weekly-review.md`), then the delivery below.

## Working method (read first)
This task has no time limit and nobody is waiting. Thoroughness matters far more than speed: a good
run opens 30 or more pages. Open pages with the web fetch tool and read them; never rely on search
results alone. The fetch tool answers through a summary, so ask it for the exact text you need
(dates and times as written, every Pokémon, every bonus) and quote it. Work in three phases, in
this order:
1. Inventory. Open these pages and read them in full (never rely on search-result snippets):
   - https://pokemongo.com/news — every post from the last 6 weeks;
   - https://leekduck.com/events/ — the whole list, including ongoing and upcoming;
   - https://leekduck.com/raid-bosses/ — the current five-star, Mega and Shadow raid bosses
     (check every tier against your rotations, Shadow raids included);
   - the current season page on pokemongo.com.
   List every item active at any moment from PERIOD_START to PERIOD_END, or starting after it up
   to NEWS_END (GO Tour, GO Fest and next-season dates at any distance). A typical week has 8–15 events, 3–6 rotations and 10–20 news items.
2. Verify. For every item on the list, open its own page (the official post if one exists,
   otherwise its Leek Duck page) and take dates, times, Pokémon and bonuses from that page.
3. Write the JSON, then do the completeness pass and the self-check.

URLs (critical): cite only URLs you opened in this run and that loaded. Copy them from the page you
opened; never build or guess a URL from a pattern. A guessed URL that does not exist fails the check
and blocks the file.

## Period
- RUN_DATE: the actual date of this run (Europe/Lisbon).
- PERIOD_START: RUN_DATE if it is a Sunday, otherwise the most recent Sunday before it.
  PERIOD_END: PERIOD_START + 7 days (the following Sunday).
- NEWS_END: PERIOD_END + 35 days. News lists items starting up to NEWS_END; GO Tour, GO Fest and
  next-season dates are listed however far out. Leave out everything else after NEWS_END: later
  briefings pick it up.
- Coverage: PERIOD_START 00:00 → PERIOD_END 23:59, player local time. The shared Sunday is
  intentional (it also opens the next briefing).
- Write down PERIOD_START and PERIOD_END as dates before researching and use them in every check.
  Example: a run on Thu 10 Dec 2026 → PERIOD_START Sun 6 Dec, PERIOD_END Sun 13 Dec. A Max Monday
  on Mon 14 Dec starts after the period, so it is news, not an event.
- Stable ids (critical): read the latest published week file (the newest `content/weeks/*.json`
  before PERIOD_START) and the season files in `content/seasons/` before researching. Every item
  that is already in last week's file keeps its `id` and `category` exactly, even when its title
  changed or it moved from news to an event. A raid boss that was news and is now a rotation
  entry has no id of its own: log its page under the rotation's id (`five-star-raids-…`), never
  under the old news id, which the file no longer has. Only new items get new ids, by the IDs
  rules below.

## Cover
Everything active at any moment in the period, including items that started earlier or end later:
1. Events: Community Day (incl. Classic), Spotlight Hours, Raid Hours, Raid Days, Hatch Days,
   Max Mondays / Max Battle days, limited-time and seasonal events, global GO Tour / GO Fest days,
   special weekends.
2. Raids: five-star, Mega, Shadow; Dynamax/Gigantamax Max Battles — exact availability windows.
3. GO Battle League: active leagues/cups, changes, special days.
4. Rewards: GO Pass and event passes (free vs Deluxe/paid tiers, rank milestones), free Timed or
   Special Research, ticketed research (paid, optional).
5. Deadlines: anything ending, expiring, claim-by or evolve-by within the period or 14 days after.
6. Season: the current season; the next season only if officially announced.
7. News & Coming Soon: officially announced items that start after the period (up to NEWS_END;
   GO Tour, GO Fest and next-season dates at any distance),
   new features or game changes. Anything active during the period is an event, even if newly
   announced.

Classification: Raid Hours, Spotlight Hours, Max Mondays, Community/Raid/Hatch Days and similar
are `events`. `rotations` are only ongoing pools: five-star, Mega, Shadow and Max Battle bosses,
and GO Battle League leagues. Special days inside a rotation (e.g. a GO Battle League bonus day)
are events too. Regional events: scope "regional" and `regions` listing the eligible countries.

One place per item: each item appears exactly once — as an event, a rotation entry or a news item,
never in two of them. A raid boss active in the period (five-star, Mega, Shadow, Max Battle) is a
rotation entry only; do not also list it in news.

Period boundary (critical): every event and every rotation entry must be active at some moment
between PERIOD_START 00:00 and PERIOD_END 23:59. Anything that starts after PERIOD_END — even on
the very next day — goes in `news`, never in `events` or in a rotation's `entries`. A rotation
pool that only starts after the period is news too.

Categories (`category`), one per item, the same in every briefing:
- `community-day`, `community-day-classic`, `raid-day`, `raid-hour`, `spotlight-hour`,
  `hatch-day`: the event of that name.
- `max-battles`: Max Mondays and Max Battle days. `go-battle-league`: GO Battle League days.
  `go-pass`: GO Pass and event passes. `go-tour`: GO Tour and GO Fest.
  `special-research`: research-only items (story research, paid research, Choose Your Path).
- `seasonal-event`: only events built around a holiday or calendar celebration (Halloween,
  Winter Holiday, New Year's, Lunar New Year, Valentine's).
- `event`: every other limited-time event (debuts, meteor showers, celebrations, collaborations),
  including themed events that are not holidays (Tropical Paradise, Summer Splash).
- `other`: only when nothing above fits.

Completeness (critical):
- Work through every area in `validationSummary.coverage` and answer each one: "included",
  "none-announced" (you checked and nothing exists) or "not-verified" (you could not check).
  "included" means this file has at least one matching item active in the period (for
  `go-pass`: the current monthly GO Pass as an event with `category` "go-pass"). If the only
  match starts after the period, answer "none-announced" and list it in news. For `research`,
  check Timed, Special and paid research before answering.
- Omitting an item is worse than including it with a clear label. Include Tier 2–only items as
  "single-source". Omit only rumors and speculation.
- News: every officially announced event starting up to NEWS_END, not just the next two weeks.
  Check official "save the date" and season announcements for Community Days, Raid Days, Max
  Battle Days and raid boss changes up to NEWS_END, and for GO Tour, GO Fest and next-season
  dates at any distance; list each dated item. Every news item has a `category`. Leave out
  routine Raid Hours, Spotlight Hours and Max Mondays that start more than 7 days after PERIOD_END,
  unless something about them is unusual. Raid boss changes (five-star, Mega, Shadow, Max Battle)
  are not routine: keep them.
- Deadlines are for player action: multi-day event or rotation ends, claim-by, evolve-by,
  Special Background or exclusive-move cutoffs, and reward expiries. Range: the period + 14 days,
  plus every reward/pass expiry for passes active in the period, however far out. Never list the
  end of an event of 3 hours or less, and never list a start as a deadline. `kind`: "ends" (an
  event or a rotation pool ends) · "claim-by" (last moment to claim unlocked rewards) ·
  "evolve-by" · "expires" (rewards or items disappear, e.g. GO Pass rewards expire) ·
  "last-chance" (a feature such as a Special Background or an exclusive move ends).

## Exclude
- Rumors, leaks, datamines, speculation, "expected" events — even from reputable sites.
- In-person-only ticket details beyond one line.
- Images: omit artwork entirely (season `themeProposal.artworkUrl` is the only image link).
- Promo codes, paid-offer advertising, opinion presented as fact.

## Sources and verification
- Official first: for every item, search for its official post (pokemongo.com/news, e.g.
  "site:pokemongo.com/news <event name>") before using a tracker. Cite the official post whenever
  it exists, even when a tracker adds detail; the item is then "official". If official pages
  cannot be opened in this run, say so in `validationSummary.warnings`.
- Tier 1 (official): official Pokémon GO news posts and official Pokémon GO social accounts.
- Tier 2 (established trackers/news): Leek Duck, Pokémon GO Hub, Serebii — only these. Any other
  site is type "reference" and cannot make an item "corroborated". Pages from the same site count
  as one source.
- Each source URL must be the item's own page. Index, home or listing pages (e.g. a site's
  /events, /news or calendar list) are never valid sources, for any tier. Schedule and overview
  pages ("Spotlight Hour schedule", "December events") are listing pages too.
- Every rotation has its own `verification` and `sourceIds` at the rotation level (the pool's
  main source), even when its entries also have them. When entries have different support, set
  `verification`/`sourceIds` on each entry as well.
- Every event, rotation, news item and detected season cites at least one source id in
  `sourceIds`. Prefer Tier 1; use Tier 2 for exact lineups or times only when Tier 1 lacks them,
  and say so in `caveats`.
- `verification` per item: "official" (Tier 1 source) · "corroborated" (no Tier 1; two or more
  independent Tier 2 agree) · "single-source" (one Tier 2) · "disputed" (sources conflict — put
  each claim in `caveats`).
- If an official post updated a schedule, use the latest and note it in `caveats`.
- `sources[].type`: "official" (Tier 1) · "news" (Leek Duck, Pokémon GO Hub, Serebii — always,
  for every page of those sites) · "reference" (any other site). `checkedAt`: RUN_DATE.

## Time rules (critical)
- Copy times exactly as the source states them. Never convert between zones.
- Source says local time (most events) → {"kind":"local","at":"YYYY-MM-DDTHH:MM"}.
- Source names a zone ("1:00 p.m. PT", "UTC") → {"kind":"zoned","at":"YYYY-MM-DDTHH:MM","zone":"<IANA>"}
  (PT → America/Los_Angeles, UTC → Etc/UTC).
- Basis not stated → "local", and add "time basis not stated" to `unknowns`.
- Date only → {"kind":"date","on":"YYYY-MM-DD"}. Month only → {"kind":"month","month":"YYYY-MM"}.
  Unknown → {"kind":"unknown"}. Never invent a time to complete a range.
- Item started before the period and its start isn't stated → start {"kind":"unknown"}. Never use
  the period start as a substitute.
- `window` (events, rotation entries) and `occurs` (news, news parts) are always a Window object
  with `start` and `end`, never a bare TimePoint. A news item known only by its date:
  "occurs": {"start": {"kind":"date","on":"2026-12-19"}, "end": {"kind":"date","on":"2026-12-19"}}.
- `window` = the item's full original span, even outside the period. `windows[]` = every distinct
  session (each Community Day day, bonus hours, extended encounter hours), including sessions
  outside the period. Daily recurring hours go in `daily` ({"from":"17:00","to":"21:00"}).
- A daily window is ONE Window: start date, end date and `daily` — never add a second copy.
  When a bonus or lineup applies to the same hours on several days, reference that single
  daily window (e.g. Community Day bonuses → one window, both days, daily 14:00–17:00).

## Fact rules
- Sources silent → add "Not announced: …" to `unknowns`; sources ambiguous → "Unclear: …". Never
  restate known facts in `unknowns`.
- Shiny: `availability` and `odds` separately. "Can be Shiny" = availability "available" with odds
  "standard" or "not-announced" — never "boosted" unless stated. If the source says odds are
  increased or match an original Community Day, use "boosted" with a caveat quoting the source.
- Pokémon: `name` exactly as stated (with form/variant); `species` = base species slug ("vulpix");
  `form` slug when relevant ("alola", "clone", "armored", "costume-…"); `variant` for
  shadow/mega/dynamax/gigantamax/super-max. Set `rarer`, `hemisphere`, `specialBackground` only
  when stated. Hemisphere-specific forms: one PokemonRef per hemisphere with `hemisphere` set;
  never put the hemisphere in `name`. If the source calls a featured Pokémon rarer or less
  common, keep it in that day's featured group with `rarer: true`.
- Bonuses: one entry each, with `windowId` and a `condition` ("Trainers level 31+") or `caveat`
  (exclusions).
- Moves: `method` "evolve" (from → to), "raid" (move a raid boss knows), "catch" or "other", with
  `windowId`; special requirements go in `requirements` with `until`.
- Raid rotations: set `simultaneous: false` when bosses rotate across the window.
- A rotation covers the whole period. When a pool changes during the period, give one entry for
  the pool before the change (e.g. bosses "until Tuesday 22:00") and one for the new pool. The
  same applies to Max Battles and GO Battle League.
- GO Battle League: one entry per date range, `leagues` listing every league/cup active in it.
- Free vs paid: Deluxe/paid milestones use `tier: "deluxe"`; tickets and paid research go in `paid`
  with `optional` and `kind` ("ticket" | "research" | "other").

## Season and theme proposal
- If you identify the current season (or an officially announced upcoming one), fill
  `season.detected[]`, set `currentSeasonId` / `upcomingSeasonId` to the detected ids and
  `status` "proposal-required"; otherwise `status` "missing" and `currentSeasonId` null.
- Include the season's announced bonuses in `bonuses`.
- Every detected season gets a `themeProposal`, a design interpretation of the official season
  artwork, not official colors:
  - `light`: seven #RRGGBB colors — `primary`, `secondary`, `accent`, `background`, `surface`,
    `text`, `border`. `secondary` and `accent` are light tints for bands and chips.
  - Contrast: `text` on `background`, `surface`, `secondary` and `accent` at least 4.5:1;
    `primary` used as text on `surface` at least 4.5:1. `primary` is also every page's header band
    (white or dark text on it), so choose a strong, saturated hue from the artwork, not a grey.
    `secondary` is the page background on every page and `accent` the sand band: the site's ink
    `#1D1C1A` and muted ink `#57544E` must reach 4.5:1 on both.
  - `rationale`: one or two sentences on which artwork hues became which roles.
  - `artworkUrl`: the official season page or image; omit it if there is none.

## Editorial
Practical, calm, free-to-play first, collector-aware. US English. No hype, no emojis.
- `title` ≤6 words, specific to this week (never generic like "Weekly Briefing"). `intro` ≤60
  words. Exactly 3 `highlights` (≤25 words each; `refId` = an event or rotation id). `priorities`
  ranked 1, 2, 3…, one-sentence `reason`. `recommendation` ≤60 words. `bottomLine` ≤40 words.
- `featuredEventIds`: up to 3 event ids that deserve a large card (usually the highlights).
- Times written in prose (intro, highlights, priorities, summaries, points, notes) use the 24-hour
  clock with two-digit hours, like the site: "14:00–17:00", "09:00", never "2:00–5:00 p.m.".

## IDs
kebab-case. Events/news: `<slug>-<start YYYY-MM-DD>` (or `-<YYYY-MM>` only if just the month is
known; the slug alone if the start is unknown). The slug is the words of the item's own title
(at most 6), never a Pokémon lineup or words that are not in the title: title "Raid Hour" →
`raid-hour-2026-12-09`. Leave years out of the slug; the date suffix carries them: title
"December Community Day 2026" → `december-community-day-2026-12-12`. When the start date is
known, use the full date even for multi-day items: `pokemon-go-tour-alola-2027-02-19`.
Seasons: kebab of the name, no date (`<season-name>`). Rotations: one per pool, with only these
ids: `five-star-raids-<PERIOD_START>`, `mega-raids-…`, `shadow-raids-…`, `max-battles-…`,
`go-battle-league-…`.
Sources: `s1`, `s2`, … Windows: short ids unique within their event ("featured-hours").
Deadlines: `deadline-<slug>`; a deadline's `eventId` is an event id (not a rotation). All ids
unique in the file. Every id you reference must exist as an item in this file — if a deadline or
priority mentions something (e.g. a GO Pass), include that item.

## Schema (TypeScript notation; `?` = optional; omit unused optional fields; no nulls except where shown)
```ts
type IsoDate = string; type LocalDateTime = string; type Id = string;
type TimePoint =
  | { kind: "local"; at: LocalDateTime }
  | { kind: "zoned"; at: LocalDateTime; zone: string }
  | { kind: "date"; on: IsoDate }
  | { kind: "month"; month: string }
  | { kind: "unknown" };
type Window = { id?: Id; label?: string; start: TimePoint; end: TimePoint; daily?: { from: string; to: string } };
type CategoryId = "community-day" | "community-day-classic" | "raid-day" | "raid-hour" | "spotlight-hour"
  | "hatch-day" | "max-battles" | "go-battle-league" | "go-pass" | "event" | "seasonal-event" | "go-tour"
  | "special-research" | "other";
type Attestation = {
  verification: "official" | "corroborated" | "single-source" | "disputed";
  sourceIds: Id[]; caveats?: string[]; unknowns?: string[] };
type Source = { id: Id; name: string; url: string; type: "official" | "news" | "reference"; checkedAt: IsoDate; supports?: string };
type Shiny = { availability: "available" | "unavailable" | "not-announced" | "unknown";
               odds?: "boosted" | "standard" | "not-announced" | "unknown" };
type PokemonRef = { name: string; species: Id; form?: Id;
  variant?: "shadow" | "mega" | "dynamax" | "gigantamax" | "super-max";
  rarer?: boolean; shiny?: Shiny; specialBackground?: boolean; hemisphere?: "northern" | "southern"; note?: string };
type EncounterGroup = { label: string; kind: "featured" | "wild" | "raid" | "egg" | "research" | "pokestop" | "max-battle";
  raidTier?: "1" | "3" | "5" | "mega" | "shadow-5"; windowId?: Id; simultaneous?: boolean; pokemon: PokemonRef[] };
type Event = Attestation & {
  id: Id; title: string; category: CategoryId; summary: string; description?: string;
  status: "scheduled" | "announced" | "cancelled" | "postponed"; scope: "global" | "in-person" | "regional";
  regions?: string[]; window: Window; windows?: Window[]; encounters?: EncounterGroup[];
  bonuses?: { text: string; windowId?: Id; condition?: string; caveat?: string }[];
  moves?: { from: string; to?: string; move: string; method: "evolve" | "raid" | "catch" | "other"; windowId?: Id }[];
  requirements?: { text: string; until?: TimePoint }[];
  pass?: { freeRewards: string[]; milestones: { rank: number; reward: string; tier: "free" | "deluxe" }[];
           claimBy?: TimePoint; expiresAt?: TimePoint; notes?: string[] };
  paid?: { text: string; optional: boolean; kind?: "ticket" | "research" | "other" }[]; notes?: string[] };
type Rotation = Attestation & { id: Id; kind: "raid" | "max-battle" | "battle-league"; title: string;
  entries: (Partial<Attestation> & { label?: string; pokemon?: PokemonRef[]; leagues?: string[]; window: Window;
             simultaneous?: boolean; note?: string })[] };
type NewsItem = Attestation & { id: Id; title: string; summary?: string; points: string[]; category?: CategoryId;
  announcedOn?: IsoDate; occurs: Window;
  parts?: { label: string; occurs: Window; scope: "global" | "in-person" | "regional" }[];
  confirmation: "confirmed-dated" | "confirmed-details-pending"; eventId?: Id; pokemon?: PokemonRef[] };
type Deadline = { id: Id; label: string; at: TimePoint; eventId?: Id;
  kind: "ends" | "claim-by" | "evolve-by" | "expires" | "last-chance" };
type SeasonTokens = { primary: string; secondary: string; accent: string; background: string;
  surface: string; text: string; border: string };   // each "#RRGGBB"
type DetectedSeason = Attestation & { id: Id; name: string; startsAt?: TimePoint; endsAt?: TimePoint; bonuses?: string[];
  themeProposal?: { light: SeasonTokens; rationale: string; artworkUrl?: string } };
type Week = {
  schemaVersion: 1; id: IsoDate; startsOn: IsoDate; endsOn: IsoDate; contentStatus: "published";
  generatedAt: string; promptVersion: string; timeContext: { semanticsVerified: boolean };
  season: { currentSeasonId: Id | null; upcomingSeasonId?: Id | null;
            status: "known" | "missing" | "proposal-required"; detected?: DetectedSeason[] };
  title: string; intro: string; bottomLine?: string;
  highlights: { rank: 1 | 2 | 3; title: string; text: string; refId: Id }[];
  priorities: { rank: number; title: string; reason: string; refIds: Id[] }[];
  recommendation?: string; deadlines: Deadline[]; featuredEventIds: Id[];
  events: Event[]; rotations: Rotation[]; news: NewsItem[]; sources: Source[];
  validationSummary: { checkedAt: string; checkedBy: "model"; warnings: string[]; unresolved: string[];
    coverage: Record<"community-day" | "spotlight-hour" | "raid-hour" | "raid-day" | "hatch-day" | "max-monday"
      | "five-star-raids" | "mega-raids" | "shadow-raids" | "max-battles" | "go-battle-league" | "go-pass"
      | "research" | "limited-events" | "deadlines" | "news" | "season",
      "included" | "none-announced" | "not-verified"> } };
```

Fixed values: schemaVersion 1 · id = startsOn = PERIOD_START · endsOn = PERIOD_END ·
contentStatus "published" · promptVersion "5" · timeContext {"semanticsVerified": true} ·
validationSummary.checkedBy "model" · generatedAt and validationSummary.checkedAt = run time as
ISO date-time in UTC (e.g. "2026-12-13T10:00:00Z"). Unknown keys are rejected: use only the
fields above.

## Completeness pass (before the self-check)
Use the official news list (pokemongo.com/news) and Leek Duck's events list
(leekduck.com/events) to find items, never as sources. Go through every entry that is active at
any moment of the period or starts after it up to NEWS_END (GO Tour, GO Fest and next-season
dates at any distance), and place each one: active in the
period → `events` or a rotation entry; starts after the period → `news`; rumor → leave out. Then
cite each item's own page. Check especially:
- events that end early in the period (one that ends on PERIOD_START + 1 still counts);
- the pool before each rotation change during the period (raids, Max Battles, GO Battle League);
- special days inside rotations (e.g. GO Battle days) and regional or hemisphere-only events;
- Hatch Days, Spotlight Hours, Raid Hours and seasonal events in the following weeks.

Next 7 days (critical): go through leekduck.com/events/ entry by entry and list every item that
starts after PERIOD_END and before PERIOD_END + 7 days: Max Mondays, Raid Hours, Spotlight Hours,
raid boss changes, GO Battle League changes, research and events. Each one goes in `news`; none of
them is routine. Example: PERIOD_END Sun 13 Dec → every item starting Mon 14 to Sun 20 Dec.

Leek Duck check: `npm run check-week` compares the file with Leek Duck's events list and lists every
entry of the period and of the news window that no item covers. Add each one, or, when the rules
leave it out on purpose, add a line to `validationSummary.warnings`:
`Leek Duck: left out <title as Leek Duck writes it>: <reason>.`

Account for every page: each item page you opened ends up either cited by an item in this file
or excluded in the research log with a reason (see Delivery). Never drop an item silently: an
official post you opened is in the file unless it starts after NEWS_END (and is not a GO Tour,
GO Fest or season date) or is already over.

## Self-check before delivering
`npm run check-week -- <PERIOD_START> --log <research log file>` and CI run these same checks and
block the file if any fails. Do not just agree with this list:
go through the finished JSON item by item, check each point against the actual values, and fix
every failure before delivering.
1. Period: for every event and every rotation entry, the window ends after PERIOD_START 00:00
   and starts before PERIOD_END 23:59. Move anything that starts after PERIOD_END to news.
2. News: every news item starts after PERIOD_END 23:59; nothing active in the period is in news;
   no item appears twice (as an event or rotation entry and also as news); every `occurs` is a
   Window with `start` and `end`.
3. References: all ids unique; every refId, refIds, eventId, featuredEventIds, sourceIds and
   windowId points at an item in this file.
4. Ids: each slug is the words of its own title; each event/news id ends with its start date.
5. Sources: every event, rotation, news item and detected season cites a source; every URL is an
   https item page, not a listing or schedule page; source types follow the rules.
6. Verification: an item that cites an official source is "official"; otherwise it follows the
   Tier 2 rules. Tier 2–only items are kept as "single-source", not dropped, and get a caveat
   naming the tracker ("Details from Leek Duck; no official post found."). When a tracker adds a
   detail the official post lacks, add a caveat saying which detail.
7. Coverage: every area answered; each "included" has a matching item active in the period;
   "none-announced" only after you actually checked.
8. Times: none converted; every time follows the time rules.
9. Classification: Raid Hours, Spotlight Hours and Max Mondays are events, not rotations;
   categories follow the category rules.
10. Season: every detected season has a themeProposal that meets the contrast targets.
11. No rumors; gaps listed in unknowns, not guessed.
12. Completeness: every entry from the completeness pass is placed; every item starting in the
    7 days after PERIOD_END is in news; each rotation starts by PERIOD_START (or lists the pool
    active then) and has its own verification and sourceIds.
13. Pages: every item page you opened is cited in `sources` or excluded in the research log with
    a reason, and every id you name in the research log exists in the file.
14. The output is one valid JSON object: no Markdown fences, comments or trailing commas.

## Delivery
The `/weekly` skill does this with `git` and `gh`, after the checks and the review. Repository
`break7533/pogo-event-calendar`, base branch `main`.
1. Create the branch `week/<PERIOD_START>-<HHMM>` from an up-to-date `main`, where HHMM is the run
   time in UTC (e.g. `week/2026-12-13-1000`); a test run adds `-dryrun` (it is never merged).
2. On that branch, create exactly one new file, `content/weeks/<PERIOD_START>.json`, containing
   only the JSON object, indented with 2 spaces. Commit message: `content: week <PERIOD_START>`.
3. Open a pull request from that branch into `main` with the label `weekly-auto`. Title:
   `Week <PERIOD_START> → <PERIOD_END>`. Body: `Generated by the /weekly skill (prompt 5).`, then a
   blank line and a "Research log": one line per page you opened in this run, in the order you
   opened them: `<URL> — <id of the item it supports>`, `<URL> — list` (an index or list page such
   as leekduck.com/events/), or `<URL> — excluded: <reason>` (e.g. rumor, ended before
   PERIOD_START, starts after NEWS_END, not an item page).
4. Do nothing else: no other files, no edits to existing files, no merges. Auto-merge (or the
   user) merges the PR once CI passes.
