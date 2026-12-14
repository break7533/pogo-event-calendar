# GO Field Guide — Phase 0 Specification

> Copy of the approved Phase 0 plan (2026-12-10). Changes from the original: local absolute paths replaced with repo-relative ones; Node 24 → 26 (decided in F1: 24 is in maintenance LTS); probe fixture files renamed in F1 (mapping in §16); `tests/fixtures/source/` added to the §11 layout; React Router v7 → v8 and TypeScript 6.0 (decided in F2: v8 is current; typescript-eslint does not support TS 7 yet); `Season` gains `sources: Source[]` in §8 (F5a: its `sourceIds` had nothing to resolve to); F5 split into F5a (validator) and F5b (preview fixture); a second ChatGPT task, the fix task (`prompts/weekly-fix.md`), added in C4 at the user's suggestion; in C5 the weekly run moved from the two ChatGPT tasks to the `/weekly` Claude Code skill, run by the user on Sundays (`prompts/weekly-review.md` replaces the fix task; §1, §10, §12 C5/S4 updated, the rest kept as history). Progress lives in `docs/roadmap.md`.

## Context
Brief `go-field-guide-codex-brief.md` defines an editorial Pokémon GO weekly briefing + event calendar (React/TS/Vite, JSON canonical, GitHub Pages). Phase 0 = inspect repo, review brief + preview briefing, produce spec + prompt set, list decisions. Work proceeds in **small stop-safe phases (§12); approving this plan = start F1 only.** The schema probe (Appendix B, runs v1–v3) is done; findings are in §8/§16.

**Confirmed with user**
- Repo read via `gh api` (sandbox breaks TLS, OSStatus -26276 → run unsandboxed). Repo becomes **public** before go-live; **default GitHub Pages URL** `https://break7533.github.io/pogo-event-calendar/`.
- Clone: **user clones the repo locally**, then starts a **new Claude Code session there** for F1.
- Name **GO Field Guide**. Audience **English, global**. **US English**.
- Times: **local unless marked**; viewer always sees own local hour.
- Routing: **React Router v8 prerender**. Artwork v1: **none stored; CSS treatment + official links**.
- Coverage: **Sunday → following Sunday (8 days)**; overlap Sunday intentional; homepage = **latest published**.
- History v1: **all JSON kept in repo** + **week pages with ‹ prev / next ›**. Archive list later.
- Preview `pokemon_go_weekly_briefing_2026-12-07_to_13.md` = **dev fixture**.
- Publishing (since C5): the user runs **`/weekly` in Claude Code on Sundays**; it researches, writes the weekly JSON, checks and reviews it locally, then creates a branch, commits that one file and opens a PR — **nothing else**. (C3–C4: a ChatGPT scheduled task through a GitHub MCP connector.) **GitHub Actions does the rest**: validate, link check, preview, **auto-merge when green**, **season/colour PR (manual review)**, deploy. Alerts: GitHub email.
- Old research prompt replaced by a new prompt set (Appendix A/B). Phase order: **pipeline early**.

---

## 1. Repository assessment
| Item | Finding |
|---|---|
| Repo | `break7533/pogo-event-calendar`, created 2026-12-10 14:23Z, "Weekly Event Calendar" |
| Contents | **Empty**: no commits/branches (API 409). `default_branch: main` nominal |
| Actions / Pages | 0 workflows / not configured |
| Visibility | Private (→ public at go-live) |
| Conflicts | None with existing work. Greenfield |

## 2. Brief review — conflicts and resolutions
| # | Brief | Problem | Resolution |
|---|---|---|---|
| 1 | Private repo + Pages | Free plan → public only | Repo goes public |
| 2 | "Browser tz when source means local" | Converting local events does nothing | `TimePoint`, `local` default |
| 3 | Shared event catalogue | Mutable records rewrite history | Events embedded per week; IDs reused across weeks |
| 4 | Verification list | Mixes confidence + completeness | Confidence enum + time precision + `unknowns[]` |
| 5 | Hand-kept `index.json`, `isLatest` | Drift; extra files for the AI to write | Derived at build → one new file per week |
| 6 | `public/data` runtime fetch | Rebuild per publish anyway | `content/` + build-time import |
| 7 | Mon–Sun week | Sunday events vanish when new briefing lands | Sun→Sun 8 days, ID = Sunday |
| 8 | 3 prompts: research → Markdown → JSON | Extra step; Markdown not canonical | **ChatGPT researches → JSON directly**; Markdown preview rendered from JSON by CI |
| 9 | Assisted first, PR + human review | User chose a scheduled ChatGPT task + auto-merge | Auto-merge only for PRs adding one new week; rest manual |
| 18 | "OpenAI API" for automation | User runs ChatGPT; its GitHub app is read-only | Write-capable MCP connector; CI is the only validator (ChatGPT can't run `npm`) |
| 10 | Nav includes Archive | History UI deferred | Nav: This week · Events · News · Season; prev/next; Archive later |
| 11 | `daydream-destinations` examples | May be read as fact | No season files until verified |
| 12 | Per-category components | Hardcoding | Data-driven `EventFeature` blocks |
| 13 | Generic `sections` ordering | Over-flexible | Fixed order + `featuredEventIds` |
| 14 | Fixture "has source links" | Preview has 0 URLs | Dev fixture only |
| 15 | Store official art | Copyright (not legal advice) | None stored v1 |
| 16 | Theme proposed/approved | Extra state | Merging season PR = approval |
| 17 | British spelling | Official game copy US | US English |

## 3. Fixture analysis (preview, Mon 7 – Sun 13 Dec 2026)
- **Events (9)**: Tropical Paradise (end only) · Max Monday Dynamax Deino · Pokémon Champions Celebration (+ free pass; ends Mon 14) · Raid Hour (boss unknown) · Starly Spotlight Hour · Minior Showers: Geminids (daily 17–21, hemisphere colours) · December Community Day (2 days, per-day Pokémon, rarer, 3 window sets, moves, Kingambit requirement, optional paid research) · GO Pass: December · GO Battle Thursday.
- **Rotations (5)**: 5★ (8 Legendaries *not simultaneous*) · Mega · Shadow (date-only end) · Max Battles · GBL (no change time).
- **News (7)**, **Deadlines (8)**, editorial (intro, 3 highlights, 6 priorities, recommendation, bottom line). "Daily schedule"/"Quick calendar" derived, not stored.
- **Beyond brief**: daily-recurring windows; shiny availability vs odds; bonus conditions/exclusions; free vs Deluxe; news sub-parts; field-level unknowns.
- **Fixture modelling**: all times `local`, `semanticsVerified: false`; `contentStatus: fixture` exempts it from Sunday-ID + source rules.

## 4. Architecture
- **Stack**: Vite + React + TS 6.0, React Router v8 (framework mode, `ssr:false` + `prerender`), Zod, lucide-react, CSS Modules + custom properties. Vitest + Testing Library, ESLint. npm, Node 26 LTS.
- **Content**: `content/weeks/<id>.json`, `content/seasons/<id>.json`. Build validates all, emits derived index (weeks, latest, prev/next, season table). JSON Schema exported to `schema/week.schema.json` for the weekly run.
- **History**: files never moved/deleted; new week = new file; "latest" derived.
- **Routing**: prerender all routes → static HTML, 200s, link previews. `base: /pogo-event-calendar/`. SPA fallback → `404.html`.
- **Time-relative UI** client-side after mount; inline head script sets `data-season` before paint.
- **Coverage**: `startsOn` = Sunday, `endsOn` = startsOn + 7; player-local 00:00 → 23:59. ID = `startsOn`.
- **Immutability**: published weeks change only via `corrections[]`, manual PR.

## 5. Information architecture & routes
| Route | Page | v1? |
|---|---|---|
| `/` | This week = latest published; stale notice if today > `endsOn` | v1 |
| `/weeks/:weekId` | Same component; ‹ prev / next ›; "Older briefing" notice; no "live" labels | v1 |
| `/events` | All weeks' events (dedupe by ID, newest wins) + dated news; filters in query | v1 |
| `/news` | Dated · details pending | v1 |
| `/season`, `/seasons/:id` | Date-active / specific; "season not recorded" state | v1 |
| `/archive`, `/events/:eventId` | Archive list, event detail | Later |

Homepage order (W8, on the season tint, content in white cards): hero band in the season primary (‹ ›, period, season, headline, notices, intro) → "Right now" panel overlapping the hero (latest week after mount: sessions running now, running events that are featured or end this week, what starts next, at most 4; otherwise, and before mount, the featured events' dates as "Key dates") → 3 numbered highlight cards → Worth doing on the sand band (priorities with reasons, recommendation, bottom line) → featured cards with Expiring beside them → raids and battles (a card per rotation, pools as a table) → at a glance (a week strip, one card per day, scrolling sideways) → passes → other events (category-tone cards, category pills) → sources/notes → a link to News. No Coming soon on This week: announced events live on `/news`. Expiring groups deadlines as Next 48 hours (latest week, after mount), This week, Later, with a date tile and a countdown. Desktop: Expiring is a sticky aside beside the featured cards. Mobile: right before them.
What is over folds away on the latest week, after mount: the days before today under "Earlier this week (n days)", passed deadlines under "Passed (n)", ended pools and ended events under "Already over (n)". What has ended also leaves the top (W9, `src/content/liveWeek.ts`): an ended featured event moves to the "Already over" fold of Other events, and its slot goes to the next event in the briefing's own ranking (Worth doing, then highlights; else the soonest global event that has not started; never a GO Pass); an ended highlight is replaced by that same next event (its title and summary), or stays last marked "Ended" when there is none; a priority whose items have all ended moves last, marked "Ended". Older weeks and the prerendered HTML always show the briefing as written. These folds are the only closed sections that may hold times (`data-over`); every other closed section names windows, never times.

## 6. Wireframes
**This week — desktop**
```
┌───────────────────────────────────────────────────────────────────────────┐
│ GO Field Guide                      This week · Events · News · Season    │
├───────────────────────────────────────────────────────────────────────────┤
│ ‹ Previous     SUNDAY 13 – SUNDAY 20 DECEMBER 2026     Next ›  [Season]   │
│                                                                           │
│  Week headline                                   ┌─ sticky aside ───────┐ │
│  Intro paragraph, ≤68ch…                         │ EXPIRING             │ │
│                                                  │ Sun 21:00 …          │ │
│  ┌1 ─────────────────┐┌2 ──────────┐┌3 ───────┐ │ Mon 20:00 …          │ │
│  │ Highlight · when  ││ Highlight  ││ Highl.  │ │ ──────────────────── │ │
│  └───────────────────┘└────────────┘└─────────┘ │ WORTH DOING 1 · 2 · 3│ │
│                                                  └──────────────────────┘ │
│  AT A GLANCE                                                              │
│  SUN 13  14:00–17:00  Community Day — Part 2       Community Day          │
│  MON 14  06:00–21:00  Max Monday · …               Max Battles            │
│          20:00        … ends                                              │
│  …                                                                        │
│  FEATURED                                                                 │
│  ┌ Event title ─────────────────────────────────────────────────────────┐ │
│  │ [season-colour band]                          Category · Global      │ │
│  │ dates · main hours · extended hours                                  │ │
│  │ 09 ───────[14━━━━━17]─────── 21   (window bar + text equivalent)     │ │
│  │ per-day Pokémon columns · ✦ shiny · rarer                            │ │
│  │ ▸ Bonuses (n, by window) ▸ Moves (n) ▸ Requirements                  │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
│  OTHER EVENTS · ROTATIONS · PASSES · PRIORITIES · COMING SOON · SOURCES  │
└───────────────────────────────────────────────────────────────────────────┘
```
**Mobile (360px)**: menu sheet; compact period bar (‹ 13–20 Dec ›); intro; highlights as stacked list; EXPIRING; WORTH DOING; timeline rows put time above title; feature card full-bleed; touch targets ≥44px.
The sketch above is the W2 layout; W8 keeps its content and order and changes the frame (see "Homepage order"): bands instead of one column, the aside beside the featured cards, feature cards with a season header band, Pokémon as chips (star = Shiny available, dashed outline + "Rarer"), bonuses as an open grid and moves as chips.

**Events**
```
Events   [Category ▾] [Status ▾] [This week | Next 30 days | All]
DECEMBER 2026 ─────────────────────────────────────────────
MON 14   Max Monday — …                   06:00–21:00              Max Battles ▸
SAT 19   Clone Special Raid Day           19 Dec · time TBA        Raid Day · Announced
JANUARY 2027 ──────────────────────────────────────────────
SAT 2    Community Day Classic            2 Jan · details pending
FEBRUARY 2027 ─────────────────────────────────────────────
         GO Tour: Alola                   In person 19–21 · Global 27–28
```
**News**: "Dated" / "Dates or details pending"; item = date block · title · points · "Announced {date}" separate from "Happens {date}" · status · sources.
**Season**: season-colour hero → name, dates, official link → bonuses | features → hemisphere notes (N | S) → upcoming. Missing: neutral "Season not yet recorded".

## 7. Visual design specification
- **Type**: Fraunces (display) + Inter (body/UI), self-hosted `@fontsource-variable/*`. `tabular-nums` for times. Scale 1.25: 13/15/17 (16 mobile)/21/26/33/41. LH 1.6 / 1.15. Measure ≤68ch.
- **Space**: 4px base — 4, 8, 12, 16, 24, 32, 48, 64, 96. Section gap 64 / 48 mobile.
- **Layout**: container 1200; main ~720; aside 300 sticky; gutter 64. Breakpoints 640 / 960 / 1200.
- **Shape**: radius 6 / 10 / 16. 1px `--rule`. One shadow token (feature cards).
- **Hierarchy**: L1 feature card (`featuredEventIds`, max 3) · L2 compact block · L3 row.
- **Neutral tokens** (contrast-checked in W1): `--paper #FAF8F4`, `--surface #FFFFFF`, `--surface-sunken #F3F0EA`, `--ink #1D1C1A`, `--ink-muted #57544E`, `--rule #E4E0D8`.
- **Season tokens**: `--season-primary/secondary/accent/background/surface/text/border` + `--season-on-primary`. Neutral fallback `#3E4C6B / #D8DFEC / #DDE3EF / #F5F7FB / #FFFFFF / #1D2433 / #D5DBE8`.
- **Season usage** (W8): the page background is `secondary` (the light tint) on every page, with content in `--surface` cards; hero bands (This week and every page header), feature-card and rotation headers in `primary` (text in `on-primary`); the sand band in `accent`; kickers, day headings, active nav. Contrast: the validator checks `text`, the site's ink and muted ink on `secondary` and `accent`, and `primary` against white or ink (header band).
- **Category tones** (W8): event cards carry a light band per category group (community, raid, battle, pass, event, research, other; `--tone-*`), always with the category as text and icon.
- **Semantic**: official `#1F7A4D`, caution `#8A5A00`, disputed/cancelled `#B3261E`, info `#1F5FA8`. Icon + text always.
- **Categories**: text + Lucide glyph, one ink colour. **Focus**: 2px `#1A5FB4` + 2px offset. **Motion**: disclosures only; reduced-motion off.
- **Confidence**: shared status → one page notice; exceptions per item; "Sources (n)" disclosure.
- **Incomplete dates**: "19 Dec · time TBA", "January 2027 · date TBA".
- **Times**: `local` → as-is + "local time"; `zoned` → browser tz + abbreviation, original on hover.
- **Footer disclaimer**: "GO Field Guide is an unofficial fan site, not affiliated with or endorsed by Niantic, Nintendo, The Pokémon Company or Game Freak. Pokémon and Pokémon GO are trademarks of their respective owners."
- **Dark mode**: tokens ready; light-only v1.

## 8. Data model (TypeScript; Zod mirrors 1:1) — draft, revised after probe
```ts
type IsoDate = string;        // "2026-12-13"
type LocalDateTime = string;  // "2026-12-13T14:00" — no offset
type Id = string;             // kebab-case, stable: "<slug>-<start-date|yyyy-mm>", reused across weeks

// Default "local". "zoned" ONLY when the source names a zone ("13:00 PT").
type TimePoint =
  | { kind: "local"; at: LocalDateTime }
  | { kind: "zoned"; at: LocalDateTime; zone: string }  // IANA
  | { kind: "date"; on: IsoDate }
  | { kind: "month"; month: string }                    // "2027-01"
  | { kind: "unknown" };

type Window = { id?: Id; label?: string; start: TimePoint; end: TimePoint;
  daily?: { from: string; to: string } };

type Verification = "official" | "corroborated" | "single-source" | "unverified" | "disputed";
type Attestation = { verification: Verification; sourceIds: Id[]; lastVerifiedAt?: IsoDate;
  caveats?: string[]; unknowns?: string[] };
// "new / continuing / updated / ended vs previous week" is DERIVED at build via identityKey —
// the model never sees the previous week, so it never writes it.
type Source = { id: Id; name: string; url: string;
  type: "official" | "news" | "reference" | "image"; checkedAt: IsoDate; supports?: string };
type Artwork = { kind: "official" | "illustrative"; src: string; alt: string; sourceUrl: string; attribution: string };

type Shiny = { availability: "available" | "unavailable" | "not-announced" | "unknown";
               odds?: "boosted" | "standard" | "not-announced" | "unknown" };
type PokemonRef = { name: string; species: Id; form?: Id;
  variant?: "shadow" | "mega" | "dynamax" | "gigantamax" | "super-max";
  rarer?: boolean; shiny?: Shiny; specialBackground?: boolean;
  hemisphere?: "northern" | "southern"; note?: string };
type EncounterGroup = { label: string; windowId?: Id; simultaneous?: boolean;
  kind: "featured" | "wild" | "raid" | "egg" | "research" | "pokestop" | "max-battle";
  raidTier?: "1" | "3" | "5" | "mega" | "shadow-5"; pokemon: PokemonRef[] };
type Bonus = { text: string; windowId?: Id; condition?: string; caveat?: string };
type MoveUnlock = { from: string; to?: string; move: string;
  method: "evolve" | "raid" | "catch" | "other"; windowId?: Id };   // probe: raid-boss moves
type Requirement = { text: string; until?: TimePoint };
type PassDetails = { freeRewards: string[];
  milestones: { rank: number; reward: string; tier: "free" | "deluxe" }[];
  claimBy?: TimePoint; expiresAt?: TimePoint; notes?: string[] };

type Event = Attestation & {
  id: Id; title: string; category: CategoryId; summary: string; description?: string;
  status: "scheduled" | "announced" | "cancelled" | "postponed";
  scope: "global" | "in-person" | "regional"; regions?: string[];   // probe v3: regional eligibility
  window: Window; windows?: Window[];
  encounters?: EncounterGroup[]; bonuses?: Bonus[]; moves?: MoveUnlock[];
  requirements?: Requirement[]; pass?: PassDetails;
  paid?: { text: string; optional: boolean; kind?: "ticket" | "research" | "other" }[];
  artwork?: Artwork; notes?: string[] };
type Rotation = Attestation & { id: Id; kind: "raid" | "max-battle" | "battle-league"; title: string;
  entries: (Partial<Attestation> & {          // probe: entry-level verification overrides rotation-level
             label?: string; pokemon?: PokemonRef[]; leagues?: string[]; window: Window;
             simultaneous?: boolean; note?: string })[] };
type NewsItem = Attestation & {
  id: Id; title: string; summary?: string; points: string[]; category?: CategoryId;
  announcedOn?: IsoDate; occurs: Window;
  parts?: { label: string; occurs: Window; scope: Event["scope"] }[];
  confirmation: "confirmed-dated" | "confirmed-details-pending";   // rumors never stored
  eventId?: Id; pokemon?: PokemonRef[]; artwork?: Artwork };
type Deadline = { id: Id; label: string; at: TimePoint; eventId?: Id;
  kind: "ends" | "claim-by" | "evolve-by" | "expires" | "last-chance" };
type DetectedSeason = Attestation & { id: Id; name: string; startsAt?: TimePoint; endsAt?: TimePoint; bonuses?: string[];
  themeProposal?: { light: SeasonTokens; rationale: string; artworkUrl?: string } };  // always sent; ignored if season known

type Week = {
  schemaVersion: 1; id: IsoDate;            // == startsOn (a Sunday)
  startsOn: IsoDate; endsOn: IsoDate;       // endsOn = startsOn + 7
  contentStatus: "fixture" | "published";
  generatedAt: string; publishedAt?: string;
  promptVersion: string;                    // CI warns if ≠ prompts/VERSION (task text is a copy)
  timeContext: { sourceZone?: string; semanticsVerified: boolean };
  season: { currentSeasonId: Id | null; upcomingSeasonId?: Id | null;
            status: "known" | "missing" | "proposal-required"; detected?: DetectedSeason[] };
  title: string; intro: string; bottomLine?: string;
  highlights: { rank: 1 | 2 | 3; title: string; text: string; refId: Id }[];
  priorities: { rank: number; title: string; reason: string; refIds: Id[] }[];
  recommendation?: string;
  deadlines: Deadline[]; featuredEventIds: Id[];
  events: Event[]; rotations: Rotation[]; news: NewsItem[]; sources: Source[];
  validationSummary: { checkedAt: string; checkedBy: "human" | "model" | "script";
                       warnings: string[]; unresolved: string[];
                       coverage: Record<CoverageArea, "included" | "none-announced" | "not-verified"> };  // probe v2: makes omissions explicit
  corrections?: { on: IsoDate; text: string }[] };
type CoverageArea = "community-day" | "spotlight-hour" | "raid-hour" | "raid-day" | "hatch-day" | "max-monday"
  | "five-star-raids" | "mega-raids" | "shadow-raids" | "max-battles" | "go-battle-league" | "go-pass"
  | "research" | "limited-events" | "deadlines" | "news" | "season";

type SeasonTokens = Record<"primary"|"secondary"|"accent"|"background"|"surface"|"text"|"border", string>;
type Season = Attestation & {
  schemaVersion: 1; id: Id; name: string; startsAt: TimePoint; endsAt: TimePoint;
  bonuses?: string[]; features?: string[]; hemisphereNotes?: { northern?: string; southern?: string };
  artwork?: Artwork;   // v1: official URL reference only
  sources: Source[];   // F5a: resolves sourceIds (the season file carries its own sources)
  theme?: { version: number; light: SeasonTokens; dark?: SeasonTokens; contrastNotes?: string } }; // absent → neutral
```
**Categories** — `src/content/categories.ts` (id, label, icon), Zod enum derived: `community-day`, `community-day-classic`, `raid-day`, `raid-hour`, `spotlight-hour`, `hatch-day`, `max-battles`, `go-battle-league`, `go-pass`, `event`, `seasonal-event`, `go-tour`, `special-research`, `other`.

**Cross-week identity** (the model can't see last week): `identityKey = category + start date (or month) + normalized title tokens`. Build matches items across weeks by `id` first, then by identityKey (same category + start date, title-token overlap ≥ 0.6). This drives Events/News dedupe and the derived new / continuing / updated / ended labels. News repeats every week by design and is deduped here.

**Validator** (`scripts/validate-content.ts`): filename == `id`; `startsOn` Sunday, `endsOn = startsOn + 7` (fixture exempt); unique IDs; refs resolve (`refId(s)`, `eventId`, `featuredEventIds`, `sourceIds`, `windowId`); end ≥ start when comparable; https URLs; known category; season ID exists or status ≠ known; `official` needs ≥1 official source; published items need ≥1 source; reused IDs keep category (warning); season ranges don't overlap; theme contrast ≥4.5:1 for text tokens; published weeks unchanged vs `main` except `corrections`. Added after probe: news `occurs.start` after `endsOn` (error); events overlap the period (error); id slug shares key words with title (warning); season id has no date suffix (error).

## 9. Season detection & theme workflow
1. Every weekly JSON reports the current + officially announced upcoming season (`season.detected[]`), each with a `themeProposal`. ChatGPT can't see the registry, so it always proposes.
2. Weekly PR CI: `scripts/detect-season.ts` compares detected IDs with `content/seasons/*.json` → `known` | `new`. Season results never block the weekly PR.
3. `new` and no `season/<id>` branch/PR → `scripts/propose-season.ts` builds `content/seasons/<id>.json` from the detected season + `themeProposal`, runs the contrast check, creates branch `season/<id>` and opens a PR labelled `season-proposal` (GITHUB_TOKEN; needs the repo setting "Allow GitHub Actions to create and approve pull requests"). It posts a palette table (role, hex, ratio, pass/fail) + rationale + official art link, then dispatches `ci.yml` on that branch so the required checks exist.
4. **Never auto-merged.** You review palette + sources, edit if needed; merge = approval. Any `content/seasons/**` change is manual.
5. Proposals for known seasons are ignored (no weekly palette churn). The weekly PR comment says "New season detected → PR #n" or "Season known".
6. Runtime `getActiveSeason(now)`; none or no `theme` → neutral + dev warning; never crash.
7. Theme per page: `/`, `/season` → date-active; `/weeks/:id` → that week's season if known, else neutral.
8. Merged in advance → switches automatically on start date.

## 10. Weekly publishing workflow (`/weekly` → PR; GitHub Actions does the rest)
**`/weekly` (C5)**, a Claude Code skill (`.claude/skills/weekly/SKILL.md`) the user runs on Sundays: research (`prompts/weekly-task.md`, reading last week's file and the season files) → `content/weeks/<id>.json` → `npm run check-week` (CI's checks locally, including the Leek Duck completeness check) → review (`prompts/weekly-review.md`: fixes, fact check, official sources, rotation gaps, stable ids, review line) → branch `week/<id>-<HHMM>`, one commit, PR labelled `weekly-auto` → watches CI and fixes the file on the same branch until the report says it merges (at most three rounds). Typing `/weekly` is the approval for that push and PR; it never merges. It uses the user's own git/`gh` credentials. Details: `docs/publishing.md`.
**Prompt drift**: the JSON carries `promptVersion`; CI warns if it differs from `prompts/VERSION` (the skill reads the prompts from the repo, so this only catches a stale run).

*C3–C4 (replaced):* **ChatGPT's job, and nothing else** (Sundays 10:00 Europe/Lisbon, web search on): research → build the weekly JSON → through a **write-capable GitHub MCP connector** (developer mode): create branch `week/<id>-<HHMM>` from `main`, commit `content/weeks/<id>.json`, open PR "Week <id> → <endsOn>". **No repo reads.** The full prompt (A2) is pasted into the scheduled task, because a task "can't access files you uploaded or stored in that project".
**Connector token**: fine-grained PAT scoped to this repo only — Contents RW + Pull requests RW, **no Workflows permission** (can't touch `.github/workflows/`). The PR author is you, so `pull_request` workflows run normally. Write actions may pause the task for approval → approve from the notification.

**GitHub Actions** (`.github/workflows/`):
- `ci.yml` (`pull_request` + `workflow_dispatch`): typecheck · lint · test · validate · **link check** (fetch every source URL; 404/410 → fail, 403/other → warn) · **Leek Duck check** (C5: every Leek Duck entry for the period and news window has an item or an explanation; blocks auto-merge) · build+prerender · contrast · **preview comment** (readable Markdown of the JSON: coverage table, verification counts, unresolved, season status, new/continuing vs previous week via identityKey) · **guard**: `weekly-auto` only if the PR *adds* exactly one `content/weeks/<id>.json`, `id` is a Sunday and no such file exists on `main`; else `manual`.
- `automerge` job (last job in `ci.yml`, `weekly-auto` + all green): season step (§9) → `gh pr merge --squash --delete-branch` → `gh workflow run deploy.yml` (a `GITHUB_TOKEN` merge doesn't trigger `push` workflows).
- `deploy.yml`: `push` main + `workflow_dispatch` → validate → build → `actions/deploy-pages`.
- **Dedupe**: a second PR for an already-published week fails the guard → the workflow closes it with a comment.
- **Failure**: PR stays open + red → GitHub email; site keeps last week + stale notice. Fix by editing the file in the PR or running `/weekly` again (it continues on the open PR).
- `main` ruleset: PR required + required checks, no required reviews; repo-admin bypass.
**Fallback** (no Claude Code session): run `prompts/weekly-task.md` in any assistant with web access, save the JSON, upload it on a new branch in the GitHub web UI and open a PR → same path (it waits for the review line, so it merges only after a review commit or by hand).

## 11. Component architecture
```
App (routes) · ThemeProvider (active season → CSS vars; neutral fallback)
└─ SiteLayout: SkipLink · Header(Wordmark, PrimaryNav, MobileMenu) · <main> · Footer(disclaimer, attribution)
Pages
├─ WeekPage ("/" latest, "/weeks/:id")
│  WeekHeader(WeekNav ‹ ›, PeriodRange, SeasonChip, ContentNotice: fixture|older|stale)
│  WeekIntro · Highlights(HighlightItem×3)
│  WeekAside[desktop aside | mobile inline](DeadlineList, PriorityList.short)
│  WeekTimeline → DayGroup(×8) → TimelineRow
│  FeaturedEvents → EventFeature · OtherEvents → EventSummary(+Disclosure → EventDetail)
│  Rotations → RotationTable · Passes → PassRewards
│  Priorities(full + recommendation) · ComingSoon → NewsRow · SourcesAndNotes(SourceList, Corrections)
├─ EventsPage: EventFilters(URL-synced) → EventTimeline → MonthGroup → EventRow(+EventDetail)
├─ NewsPage: NewsGroup(dated|pending) → NewsItem
├─ SeasonPage: SeasonHero · SeasonFacts · SeasonBonuses · HemisphereNotes · UpcomingSeason | SeasonMissing
└─ NotFoundPage
Event blocks: EventMeta(CategoryLabel, StatusLabel, ScopeLabel, ChangeLabel) · WindowBar · EncounterGroups → PokemonList → PokemonName(marks)
  BonusList(by window) · MoveTable · RequirementNote · PassRewards · CaveatList · SourceList
Primitives: TimeText(TimePoint) · TimeRange · DateBlock · Label · Disclosure · Section · VisuallyHidden
lib: time/ · content/ (load, resolve, aggregate, latestWeek, prevNext) · season/ (getActiveSeason, applyTheme)
```
**Repo layout**
```
content/{weeks,seasons}/   schema/ (generated)
prompts/{weekly-task.md,weekly-review.md,VERSION,README.md}   (read by the /weekly skill, .claude/skills/weekly/)
src/{app,pages,components/{layout,week,events,news,season,common},content,lib,theme}
scripts/{validate-content,check-links,detect-season,propose-season,check-contrast,render-preview,guard}.ts
tests/fixtures/{source/,weeks/2026-12-07.json,probe/,invalid/}   (source/ = raw backup of the dev investigation, not read by code; may be removed later)
docs/{spec,content-model,time-semantics,publishing,fixture-coverage}.md
.github/{workflows/{ci,deploy}.yml,pull_request_template.md}   CLAUDE.md
```

## 12. Roadmap + acceptance criteria (one phase at a time, each approved separately)
**Schema probe (done before approval)**
User runs Appendix B in Codex/ChatGPT with web search → one JSON file `probe-2026-12-13.json` (now `tests/fixtures/source/probe-v1-2026-12-13.rtf.json`) (schema notes inside `validationSummary.warnings` as `SCHEMA: …`). I review fit, adjust §8 and prompts.
AC: probe JSON reviewed; each `SCHEMA:` note resolved (adopt / reject with reason) in §8. **v1–v3 done → §16. Schema stable for Track F.**

### Small phases — stop-safe rules
- **One phase = one small PR** (or the first commit), merged to `main` with checks green. Typical size: 1 session.
- **Every phase ends in a working state**: nothing half-wired, no failing checks, no partly enabled automation.
- **Switches are flipped last, in their own phase**: deploy (S1), auto-merge (S2), season PRs (S3), schedule (S4). Until then nothing happens unattended.
- **Progress is tracked in `docs/roadmap.md`** (checkbox per phase + one-line notes). Each new session starts with: read `CLAUDE.md` → `docs/roadmap.md` → the phase section in `docs/spec.md`.
- I ask before every push/merge, and before every setting you have to change on GitHub or in ChatGPT.

Dependencies: **F → (C and W in either order or interleaved) → S**. Within a track, go in order.

#### Track F — Foundation (code only, nothing visible)
**F1 — Repo bootstrap.** You: clone locally; copy the preview + three test-run JSONs into `tests/fixtures/source/`; start Claude Code there. I: `README`, `.gitignore`, `.nvmrc` (Node 26), `CLAUDE.md`, `docs/spec.md` (this plan), `docs/roadmap.md`. First commit → `main` (ask first).
Done when: `main` exists, docs readable, no code yet. (Env note: `gh api` needs the sandbox off — TLS OSStatus -26276.)

**F2 — App scaffold.** Vite + React + TS + React Router v8 (framework mode, `ssr:false`, `prerender`, `base: /pogo-event-calendar/`), one placeholder page, ESLint, Vitest, npm scripts `dev/build/preview/test/lint/typecheck`.
Done when: all scripts pass; `npm run preview` shows the placeholder under the base path.

**F3 — Time library.** `src/lib/time`: parse/compare/format `TimePoint`, `local` vs `zoned` (Intl), date/month/unknown, ranges, "now" helpers. Tests incl. DST + zone edges.
Done when: tests green; no UI uses it yet.

**F4 — Content schema.** Zod schemas + inferred types (§8), `categories.ts`, JSON Schema export (`npm run schema` → `schema/week.schema.json`).
Done when: the v3 test-run JSON parses (after dropping the obsolete `change` fields); schema file generated.

**F5 — Validator + fixtures.** `npm run validate` (cross-file rules §8, incl. coverage, overlap, refs, Sunday IDs, season IDs); invalid fixtures + tests; preview → `tests/fixtures/weeks/2026-12-07.json` + `docs/fixture-coverage.md`; clean the RTF v1 file.
Done when: fixture + v3 pass; every invalid fixture fails with a clear message; coverage doc has 0 unmapped lines.

#### Track C — Content pipeline (no automation yet)
**C1 — CI checks (report only).** `ci.yml` on `pull_request` + `workflow_dispatch`: typecheck · lint · test · validate · build. No merge, no deploy.
Done when: a test PR shows green checks; a broken PR shows red.

**C2 — PR helpers.** Link check, preview comment (readable Markdown of the week JSON), guard verdict (`weekly-auto` / `manual`) as a label/comment — still **no merging**.
Done when: a test week PR gets the comment + correct label; a `src/` PR is labelled `manual`.

**C3 — Weekly prompt + manual run.** `prompts/weekly-task.md` (Appendix A2), `prompts/VERSION`, `prompts/README.md` (incl. connector + scoped-token setup). You: create the fine-grained PAT, add the GitHub MCP connector in ChatGPT, run the prompt **manually once** (any day; the period is dynamic).
Done when: ChatGPT opened a PR by itself; CI ran on it; the result is reviewed; you merge or close it by hand. Notes on approval pauses recorded in `docs/roadmap.md`.

**C4 — Prompt tuning (repeatable, optional).** Fix rule gaps found in C3, bump `prompts/VERSION`, run again.
Done when: one manual run passes with no rule errors and full coverage. Can be repeated any time.

**C5 — Weekly run in Claude Code** (added 2026-12-12, after the simulated Sunday run PR #41). The `/weekly` skill replaces the ChatGPT tasks: research, local checks (`npm run check-week`), review, PR and CI fixes in one session the user starts. Pipeline fixes: the research-log check reads the first commit with items; ids an earlier week uses skip the naming warnings; the report recognizes news that became an event or rotation pool; a Leek Duck completeness check in PR helpers blocks auto-merge on unexplained misses.
Done when: checks pass; a dry run (`/weekly <id> dryrun`) gets "dry run: would merge" from CI and scores at least as well as PR #41.

#### Track W — Website (works on fixture/real files already in `content/weeks/`)
**W1 — Design system + shell.** Tokens, self-hosted fonts, neutral theme, SiteLayout, header/nav, mobile menu, footer disclaimer, empty pages for This week / Events / News / Season.
Done when: shell responsive at 360/768/1280, keyboard nav + visible focus, axe 0 serious/critical.

**W2 — This week page, top half.** WeekHeader, intro, highlights, deadlines aside, at-a-glance timeline (8 days).
Done when: renders the latest week from JSON with no hardcoded text; no event time inside a collapsed disclosure.

**W3 — This week page, bottom half.** Featured EventFeature blocks, other events, rotations, passes, priorities, coming soon, sources & notes.
Done when: every line in `fixture-coverage.md` is visible on the page.

**W4 — Week pages + history.** `/weeks/:id`, ‹ prev / next ›, older/stale/fixture notices, identityKey (derived new / continuing labels).
Done when: prev/next correct at both ends; older weeks show no "live" labels.

**W5 — Events + News pages.** Aggregation across weeks (dedupe by identityKey), filters in the query string, dated vs pending news.
Done when: adding a new week file shows up on both pages with no code change.

**W6 — Season theming.** `getActiveSeason`, inline head script (no flash), neutral fallback, Season page + "not recorded" state.
Done when: a temporary test season file switches the theme on its date; an unknown/missing season → neutral + dev warning.

**W7 — Prerender all routes.** Every route known from content prerendered; `404.html` fallback; base-path checks.
Done when: every route loads directly in `npm run preview`.

#### Track S — Switches (each turns on one automation)
**S1 — Go live (deploy only).** You: make the repo public, set Pages source to Actions. I: `deploy.yml` (push to `main` + manual dispatch).
Done when: the site is live at `break7533.github.io/pogo-event-calendar/`; direct links work. Merges are still manual.

**S2 — Auto-merge.** `main` ruleset (PR required + required checks, admin bypass), `automerge` job, deploy dispatch after merge.
Done when: a `weekly-auto` PR merges + deploys unattended; a `manual` PR stays open; an invalid week PR stays open + red.

**S3 — Season PRs.** `detect-season`, `propose-season`, contrast check, palette comment, CI dispatch on the season branch; repo setting "Allow GitHub Actions to create and approve pull requests" (you).
Done when: a simulated new season opens a `season-proposal` PR that is **not** merged; a known season is ignored.

**S4 — Weekly run on** (redefined in C5: no schedule; the user runs `/weekly` on Sundays).
Done when: one real Sunday `/weekly` run goes end-to-end with no hand edits (run → PR → checks → auto-merge → deploy).

**Later**: Archive list page, event detail pages, dark mode, display-tz selector, artwork revisit.

Testing (brief §13, adopted wholesale): data cases → F3–F5 · publishing cases → C1–C3, S2 · UI cases → W1–W7 · season cases → W6, S3.

## 13. Risks
1. **Unreviewed AI content auto-published** → strict validator, sources required, guard allowlist, verification labels, `corrections[]`.
2. Wrong time basis → `local` default, `zoned` only when the source names a zone; DST/zone edge tests.
3. Large nested JSON written during research → schema file + validator + format-only retries; the probe measures this early.
4. IP/trademark → disclaimer, no stored art. Not legal advice.
5. *(C3, obsolete since C5)* **Unverified**: whether ChatGPT scheduled tasks can use custom write-capable MCP connectors, on which plan, and whether every write pauses for approval. Verify in C3 (manual run) before S4 (schedule); manual-upload fallback defined (§10).
5b. *(C3, obsolete since C5)* Connector token leak → scoped to one repo, contents + PRs only, no Workflows permission; guard blocks anything except one new week file.
5c. Prompt drift (task copy vs repo) → `promptVersion` warning in CI.
5d. No previous-week context → identityKey matching at build; title drift could split one event into two → validator warns on near-duplicates. C5: the run reads last week's file and keeps its ids.
5e. (C5) `/weekly` runs with the user's credentials, so it could push more than the week file → skill rules limit it to its own branch and file; the guard labels any other PR `manual`; PR helpers still runs only the base branch's code.
6. Schema churn → `schemaVersion`; prompts change in the same PR as schema.
7. Overlap Sunday duplicates items → stable IDs + newest-wins aggregation.
8. Prerender vs client clock → relative UI client-only.

## 14. Decisions — need your approval (recommended default)
- D2 `content/` + build-time import + **derived indexes**.
- D4 Events **embedded per week** + IDs reused; newest-wins aggregation.
- D8 Theme: own season on `/weeks/:id`; date-active on `/`, `/season`.
- D9 Light-only v1. D10 Fixed section order + `featuredEventIds`.
- D11 Verification: official / corroborated / single-source / unverified / disputed.
- D12 Fraunces + Inter, self-hosted. D13 npm, Node 26, Vitest, ESLint, CSS Modules.
- D14 Published weeks immutable except `corrections[]` (manual PR).
- D15 **The ChatGPT task writes JSON directly**; PR Markdown preview rendered from JSON by CI.
- D16 Auto-merge guard = PR *adds* exactly one new week file.
- D17 Footer disclaimer (§7). D18 Prompt set (Appendix A/B).

## 15. Unresolved questions
None blocking F1. Verify in C3/S4: custom MCP connector usable from a ChatGPT *scheduled* task; approval-pause behaviour; schedule time zone (10:00 Europe/Lisbon). (C3 verified the connector; C5 replaced the tasks with `/weekly`.)

## 16. Schema probe v1 results (run 2026-12-10, `probe-2026-12-13.json`)
**Fixture files** (in `tests/fixtures/source/`, renamed in F1; contents unchanged): v1 `probe-2026-12-13.json` → `probe-v1-2026-12-13.rtf.json` (still RTF; cleaned in F5) · v2 `go-field-guide-weekly-2026-12-06.json` → `probe-v2-2026-12-06.json` · v3 `go-field-guide-weekly-2026-12-06 (1).json` → `probe-v3-2026-12-06.json` · preview `pokemon_go_weekly_briefing_2026-12-07_to_13.md` unchanged.

**File**: TextEdit saved it as **RTF** (`{\rtf1…`, U+2028 line breaks), so it isn't JSON as-is. After stripping: **valid JSON**, ~50 KB. Manual runs: save as plain text (`pbpaste > probe-2026-12-13.json`). Not a production issue, since the task commits the file itself through the connector.

**Fit**: 5 events · 7 rotations · 7 news · 9 deadlines · 3 highlights · 6 priorities · 18 sources (13 official). All enums valid, all TimePoint formats valid. `zoned` used correctly for the GBL rotation (13:00 PT) and the remote raid limit; `daily` used for Minior. Season detected: Daydream Destinations (1 Dec 10:00 → 1 Mar 10:00 local), with an official URL cited — still needs a human check.

**Errors found (the validator must catch them)**
1. 3 dangling refs: `go-pass-december-2026-12-01` is referenced by 2 deadlines + priority 4 but never defined.
2. A news item active during the period (Duolingo, from 10 Dec) should have been an event.
3. ID/title mismatch: `chimecho-hatch-day-…` titled "Chingling Hatch Day".

**Rule gaps → fixed in the Appendix B prompt**
- Raid Hour + Spotlight Hour were modelled as raid *rotations*; Max Monday was merged into the Max Battle rotation → explicit classification rule.
- Shadow Dialga's start was set to the period start (invented) → unknown-start rule.
- The CD `window` spans Sat 14:00 → Sun 17:00, but only Sunday sessions were listed → full span + all sessions rule.
- CD shiny "same as original Community Days" was coded `standard` → `boosted` + caveat rule.
- A generic news index page was cited as `official`; two pages of one site counted as two sources; an unlisted site (Mobalyst) was used → Tier 2 whitelist + specific-page rule.
- Known facts were put in `unknowns`; generic title "Pokémon GO Weekly Briefing".

**Schema changes adopted (§8)**: per-entry attestation on rotation entries · `leagues[]` replaces `league` · `MoveUnlock.method` with optional `to` (raid-boss moves) · `paid[].kind`.

**SCHEMA notes rejected**: daily Legendary schedule (not published; `simultaneous:false` + note is enough) · Shadow-raid suspension field (caveat is enough) · Spotlight in `Rotation.kind` (Spotlight = event) · standard daily Raid Pass/Breakthrough (out of scope) · Minior form value (`form: "meteor"` is enough) · GBL rebalance (goes to news when dated).

**Content conflicts, preview vs probe (can't verify here; per-item sources + link check exist for this)**: CD move list (preview has Garchomp/Tinkaton, probe has Zoroark/Thievul) · raid rotation change 06:00 vs 10:00 · Shadow Dialga end date-only vs 22:00 · Chingling vs Chimecho.

**Research-depth gaps (not schema)**: Champions Celebration is missing raid tiers + pass rewards; Minior hemisphere colours missing; Saturday CD session omitted.

### Probe v2 (`go-field-guide-weekly-2026-12-06.json`, revised prompt)
**File**: plain JSON, valid as-is, 33 KB. **Period 6 → 13 Dec, not the fixed 13 → 20** (model or user changed it — see question). Useful side effect: it covers almost the same week as the preview.
**Rule compliance**: **0 errors** with the extended checks (refs, overlap, news-after-period, season id, Tier 2 hosts, verification vs source types, title slugs). Fixed vs v1: both CD sessions + `boosted` with caveat; full 14-move list (v1 and the preview each had partial lists); GO Pass defined; entry-level verification used (Mega Gengar `single-source`); `leagues[]`; season id `daydream-destinations`; specific title.
**Coverage regression (main problem)**: 4 events · 2 rotations · 3 news · 3 deadlines · 10 sources. Missing vs the preview (same week): Max Monday Deino, Raid Hour, Starly Spotlight Hour, GO Battle Thursday, Tropical Paradise end, Shadow raids, Max Battle rotation, Regidrago/Mega Slowbro until Tue; news Clone Raid Day, Chingling Hatch Day, Jan 2027 days, GO Tour: Alola; deadlines Special Background, Minior end, GO Pass end/expiry. Cause: the strict sourcing rules made the model **drop** items instead of labelling them `single-source`.
**Remaining rule slip**: `leekduck.com/events` (a listing page) cited for Mega Gengar. Minior hemisphere encoded in `name` instead of `hemisphere`.
**SCHEMA notes**: all 4 rejected — per-Pokémon odds already fit (`shiny` sits on PokemonRef); date-only bounds are allowed; the other two are data notes, not schema problems.
**Changes adopted**: `validationSummary.coverage` (each area answered: `included` / `none-announced` / `not-verified`) so omissions become explicit; prompt says that omitting an item is worse than a labelled `single-source` one; news horizon = every announced event in the next ~3 months; listing pages banned for Tier 2 too; hemisphere rule. Validator: every coverage key present; a Tier 2 URL path that looks like a listing → warning.

### Probe v3 (`go-field-guide-weekly-2026-12-06 (1).json`, coverage checklist; period 6 → 13 Dec, correct by the dynamic rule)
**File**: plain JSON, valid, 60 KB. **0 errors**; the only warnings are the leftover `change` fields (ignored; derived at build now). All 17 coverage areas answered.
**Counts**: 9 events · 3 rotations (6 pools) · 5 news · 16 deadlines · 16 sources (13 official, all specific pages; Tier 2 = Pokémon GO Hub only, correctly counted as one source → `single-source`).
**Agrees with the preview** (independent run, same week): 06:00 raid change + 22:00 ends · Max Monday 06–21 · GBL 13:00 PT in two ranges · Champions 1★/3★/5★ + pass milestones free vs Deluxe + claim-by 16 Dec 20:00 · CD both days, 14 moves (includes all 7 preview moves) · Kingambit requirement · Chingling Hatch Day 11–17 · Tropical Paradise end Mon 20:00 · GO Pass Dec 5 Jan / 7 Jan. The v1 conflicts are resolved in the preview's favour.
**New vs preview**: Summer Splash (regional), Choose Your Path, New Year's 2027, season detection.
**Gaps → prompt fixes (applied to Appendix B)**: GO Battle Thursday missing → special days in rotations are events · January 2027 days + Tour: Alola missing → explicit "save the date" check · deadlines noisy (1-hour ends, a "begins" entry) and GO Pass expiries cut by the 14-day limit → player-action deadline rule · Minior daily window duplicated and CD bonuses linked only to Saturday → one daily window, referenced by multi-day bonuses · Piplup/Gible/Deino lost `rarer` → rarer rule · season bonuses empty → rule.
**SCHEMA notes**: adopted `regions[]` (regional eligibility). Rejected: daily + span "can't be encoded" (it can: one Window + `daily`); Deluxe list incomplete (data); event raids vs rotation pool overlap (both valid; UI dedupes); coverage keys for regional/breakthroughs (kept stable); date-only Shadow bounds (allowed); 14-day cut-off (rule fixed instead).
**Still unverifiable here** (left for sources + link check): Half Hatch Distance window (featured vs extended hours); whether Piplup/Gible/Deino had boosted odds; pass name "Collaboration Celebration".
**Verdict**: schema is stable enough for Track F. Remaining work is prompt tuning, retested in C3/C4 with the real ChatGPT task.

---

## Appendix A — Production prompt set (committed in C3)

### A1. Why the old prompt is replaced
| Old prompt | Problem | New rule |
|---|---|---|
| "Tailored to Portugal (Europe/Lisbon)" | Mixes local + fixed times | Basis per time: `local` / `zoned` |
| "Upcoming Monday–Sunday week" | No explicit dates; Sunday loss | Explicit Sunday → Sunday period |
| "Reliable event calendars" | No hierarchy | Tier 1 official / Tier 2 trackers; verification per item |
| "Cite sources/links" | Not per claim | `sourceIds` per item; source table |
| "Distinguish rumors" | Rumors leak in | Rumors excluded |
| "Avoid repeating stale news" | No memory | Reads previous week JSON; `change`; reuse IDs |
| "Concise" | Fights completeness | Editorial concise; facts complete |
| "Shiny opportunities and boosted odds" | Conflates | Availability vs odds |
| Free-form output | Unconvertible | JSON against schema + validator |

### A2. `prompts/weekly-task.md` — the one prompt pasted into the ChatGPT scheduled task
*(History: the plan for prompt 1. The current text is `prompts/weekly-task.md`, read by `/weekly` since C5.)*
= Appendix B (v3, after the probe is reviewed) with these changes:
- **Remove** the probe parts ("This run also tests the schema", `SCHEMA:` notes, file-attachment output).
- **Season**: status is always "proposal-required" when a season is detected (registry unknown); CI decides known/new.
- **Add `themeProposal`** to each detected season: 7 tokens (primary, secondary, accent, background, surface, text, border) inspired by the official season artwork; `rationale` (dominant hues → roles); `artworkUrl` (official page/image only, omit if none); targets: text on background/surface ≥4.5:1, primary as text on surface ≥4.5:1, accents ≥3:1. Say it's a design interpretation, not official colours.
- **Add `promptVersion`** fixed value (matches `prompts/VERSION`).
- **Replace Output with Delivery**:
  1. Repository `break7533/pogo-event-calendar`, base `main`.
  2. Create branch `week/<PERIOD_START>-<HHMM UTC>` from `main`.
  3. Commit one new file `content/weeks/<PERIOD_START>.json` (only the JSON object), message `content: week <PERIOD_START>`.
  4. Open a PR into `main` titled `Week <PERIOD_START> → <PERIOD_END>`, body `Generated by the weekly ChatGPT task (prompt <promptVersion>).`
  5. Do nothing else: no other files, no edits, no merges, no repo reads.
  6. Reply with the PR link only. If any step fails, attach the JSON as `go-field-guide-weekly-<PERIOD_START>.json`, name the failed step, and stop.

### A3. Season proposal = script, not a prompt
`scripts/propose-season.ts` turns `season.detected[] + themeProposal` into `content/seasons/<id>.json` (name, dates + basis as stated, sources, bonuses, official art as URL reference only), runs the contrast check, and opens the `season-proposal` PR (§9). No separate season prompt.

---

## Appendix B — Schema probe prompt (run now; self-contained)
````markdown
# GO Field Guide — weekly research → JSON (v3)

You are the research editor for GO Field Guide, an English-language Pokémon GO planning site
for players worldwide. Research current, real information with web search and return it as JSON
in the draft schema below. This run also tests the schema: report where it did not fit inside the
JSON (see Output). Accuracy beats coverage. Never guess, never fill gaps, never invent sources.

## Period
- RUN_DATE: the actual date of this run (Europe/Lisbon).
- PERIOD_START: RUN_DATE if it is a Sunday, otherwise the most recent Sunday before it.
  PERIOD_END: PERIOD_START + 7 days (the following Sunday).
- Coverage: PERIOD_START 00:00 → PERIOD_END 23:59, player local time. The shared Sunday is
  intentional (it also opens the next briefing).
- PREVIOUS_WEEK: none for this run. KNOWN_SEASONS: none (registry is empty).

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
7. News & Coming Soon: officially announced items that start after the period (up to ~3 months),
   new features or game changes. Anything active during the period is an event, even if newly
   announced.

Classification: Raid Hours, Spotlight Hours, Max Mondays, Community/Raid/Hatch Days and similar
are `events`. `rotations` are only ongoing pools: five-star, Mega, Shadow and Max Battle bosses,
and GO Battle League leagues. Special days inside a rotation (e.g. a GO Battle League bonus day)
are events too. Regional events: scope "regional" and `regions` listing the eligible countries.

Completeness (critical):
- Work through every area in `validationSummary.coverage` and answer each one: "included",
  "none-announced" (you checked and nothing exists) or "not-verified" (you could not check).
- Omitting an item is worse than including it with a clear label. Include Tier 2–only items as
  "single-source". Omit only rumors and speculation.
- News: every officially announced event in the next ~3 months, not just the next two weeks.
  Check official "save the date" and season announcements for Community Days, Raid Days,
  GO Tour and GO Fest dates, and list each dated item.
- Deadlines are for player action: multi-day event or rotation ends, claim-by, evolve-by,
  Special Background or exclusive-move cutoffs, and reward expiries. Range: the period + 14 days,
  plus every reward/pass expiry for passes active in the period, however far out. Never list the
  end of an event of 3 hours or less, and never list a start as a deadline.

## Exclude
- Rumors, leaks, datamines, speculation, "expected" events — even from reputable sites.
- In-person-only ticket details beyond one line.
- Images: omit artwork entirely.
- Promo codes, paid-offer advertising, opinion presented as fact.

## Sources and verification
- Tier 1 (official): official Pokémon GO news posts and official Pokémon GO social accounts.
- Tier 2 (established trackers/news): Leek Duck, Pokémon GO Hub, Serebii — only these. Any other
  site is type "reference" and cannot make an item "corroborated". Pages from the same site count
  as one source.
- Each source URL must be the item's own page. Index, home or listing pages (e.g. a site's
  /events, /news or calendar list) are never valid sources, for any tier.
- When rotation entries have different support, set `verification`/`sourceIds` on each entry.
- Every event, rotation, news item and detected season cites at least one source id in
  `sourceIds`. Prefer Tier 1; use Tier 2 for exact lineups or times only when Tier 1 lacks them,
  and say so in `caveats`.
- `verification` per item: "official" (Tier 1 source) · "corroborated" (no Tier 1; two or more
  independent Tier 2 agree) · "single-source" (one Tier 2) · "disputed" (sources conflict — put
  each claim in `caveats`).
- If an official post updated a schedule, use the latest and note it in `caveats`.
- `sources[].type`: "official" | "news" | "reference". `checkedAt`: RUN_DATE.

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
- GO Battle League: one entry per date range, `leagues` listing every league/cup active in it.
- Free vs paid: Deluxe/paid milestones use `tier: "deluxe"`; tickets and paid research go in `paid`
  with `optional` and `kind` ("ticket" | "research" | "other").

## Editorial
Practical, calm, free-to-play first, collector-aware. US English. No hype, no emojis.
- `title` ≤6 words, specific to this week (never generic like "Weekly Briefing"). `intro` ≤60 words. Exactly 3 `highlights` (≤25 words each; `refId` = an event
  or rotation id). `priorities` ranked, one-sentence `reason`. `recommendation` ≤60 words.
  `bottomLine` ≤40 words.
- `featuredEventIds`: up to 3 event ids that deserve a large card (usually the highlights).

## IDs
kebab-case. Events/news: `<slug>-<start YYYY-MM-DD>` (or `-<YYYY-MM>` if only the month is
known); the slug comes from the item's own title. Seasons: kebab of the name, no date
(`<season-name>`). Rotations: `<kind-slug>-<PERIOD_START>`. Sources: `s1`, `s2`, … Windows: short ids
unique within their event ("featured-hours"). Deadlines: `deadline-<slug>`. All ids unique in the
file. Every id you reference must exist as an item in this file — if a deadline or priority
mentions something (e.g. a GO Pass), include that item.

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
type DetectedSeason = Attestation & { id: Id; name: string; startsAt?: TimePoint; endsAt?: TimePoint; bonuses?: string[] };
type Week = {
  schemaVersion: 1; id: IsoDate; startsOn: IsoDate; endsOn: IsoDate; contentStatus: "published";
  generatedAt: string; timeContext: { semanticsVerified: boolean };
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
contentStatus "published" · timeContext {"semanticsVerified": true} · validationSummary.checkedBy
"model" · generatedAt = run time as ISO date-time in UTC (e.g. "2026-12-13T10:00:00Z").
Season: include the season's announced bonuses in `bonuses`.
If you identify the current (or an officially announced upcoming) season, fill `detected[]`,
set currentSeasonId / upcomingSeasonId to the detected ids and status "proposal-required";
otherwise status "missing" and currentSeasonId null.

## Output
- Produce one valid Week JSON object as a downloadable UTF-8 file attachment named
  `go-field-guide-weekly-<PERIOD_START>.json`. The file contains only the JSON object: no Markdown
  fences, no comments, no trailing commas, no surrounding prose.
- Do not paste the JSON into the chat. In the chat reply, give only a short label and the
  download link. If file creation is not supported in this run, say so plainly; never pretend a
  file was attached.
- Report schema problems inside the JSON: add entries to `validationSummary.warnings` that start
  with "SCHEMA: " — information you found but could not represent cleanly, fields you never
  needed, rules that were ambiguous, anything you had to omit.

## Self-check before answering
- Every event, rotation, news item and detected season has verification + sourceIds; every source
  has an https URL.
- No time converted; every time follows the time rules.
- No rumors; gaps listed in unknowns, not guessed.
- All ids unique; all references resolve (refId, refIds, eventId, featuredEventIds, sourceIds, windowId).
- Every id's slug matches its own title.
- Events overlap the period; news items start after it; nothing active in the period is in news.
- Raid Hours, Spotlight Hours and Max Mondays are events, not rotations.
- Every coverage area answered; "none-announced" only after you actually checked.
- Nothing dropped for lack of an official page: Tier 2–only items are included as "single-source".
````
