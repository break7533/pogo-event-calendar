# Content model

The data model is spec §8. The source of truth is the Zod code in `src/content/schema/`; types are inferred from it (`Week`, `Event`, `Season`, …).

## Files

| Path | Schema | Notes |
|---|---|---|
| `content/weeks/<startsOn>.json` | `WeekSchema` (`week.ts`) | One per briefing, Sunday → following Sunday. Never moved or deleted. |
| `content/seasons/<id>.json` | `SeasonSchema` (`season.ts`) | Changed only by manual PR; merging = approval (spec §9). Carries its own `sources[]`. |
| `schema/week.schema.json` | generated | `npm run schema`. A test fails when it is out of date. |
| `src/content/categories.ts` | — | Category ids, labels, Lucide icon names. The schema enum is derived from it. |

## What the schema checks

- **Shape:** every object is strict, so unknown or misspelled keys are errors. Required vs optional follows spec §8.
- **Field formats:** kebab-case ids; `YYYY-MM-DD`, `YYYY-MM-DDTHH:MM`, `YYYY-MM`, `HH:MM`, checked as real dates and times; IANA zones (no raw offsets); https URLs; `#RRGGBB` colors; UTC timestamps ending in `Z`.
- **Enums:** categories, verification levels, statuses, coverage areas (all 17 required) and the other enum fields.
- **Small limits:** at most 3 highlights (ranks 1–3) and 3 featured events; daily hours must differ.

## What the validator checks

`npm run validate` (`scripts/validate-content.ts`, logic in `src/content/validate/`). Runs the schema first. When a week file fails it, the rules below still run on the list items that pass their own schema (`src/content/validate/salvage.ts`), so one CI pass shows most problems; paths keep the file's own indexes. Errors fail (exit code 1); warnings never do.

| Rule | Level | Checks |
|---|---|---|
| `json`, `schema` | error | File is JSON and matches the schema. |
| `schema-partial` | warning | The week failed the schema: lists the items the rules below skipped, or says they did not run (an error outside the item lists). References to skipped items, and highlight, priority and "included" coverage checks for lists that lost items, wait for the next run. |
| `filename-id` | error | File name is `<id>.json` (weeks and seasons). |
| `id-start` | error | Week `id` = `startsOn`. |
| `period-sunday`, `period-length` | error | Published weeks start on a Sunday and end 7 days later. Fixtures are exempt. |
| `duplicate-id` | error | Item ids unique within a week; window ids unique within an event. |
| `ref-unresolved` | error | Every `refId`, `refIds`, `eventId`, `featuredEventIds`, `sourceIds` and `windowId` resolves. |
| `window-order` | error | No window ends before it starts, for any viewer zone. |
| `event-outside-period` | error | Every event overlaps the period. |
| `rotation-outside-period` | error | Every rotation entry overlaps the period (a future pool is news). |
| `rotation-id` | warning | One rotation per pool with a fixed id: `five-star-raids-`, `mega-raids-` or `shadow-raids-` (kind `raid`), `max-battles-`, `go-battle-league-`, followed by `startsOn`. |
| `rotation-gap` | warning | A rotation covers the start of the period: its first entry starts no more than 12 hours after it (otherwise the pool before a mid-week change is missing). |
| `news-in-period` | error / warning | News starts after the period (error); a month-only start that may overlap is a warning. |
| `missing-source` | error | Published items cite at least one source. Fixtures are exempt. |
| `official-source` | error | `official` items cite an official source. |
| `season-ref` | error | `known` → season in `content/seasons/`; `proposal-required` → in `detected[]`; `missing` → `currentSeasonId` null. |
| `season-id` | error | Season ids carry no date suffix. |
| `highlights` | error | Exactly 3 highlights, ranked 1, 2, 3. |
| `season-overlap` | error | Season files do not overlap in time. |
| `theme-contrast` | error | Season text pairs (text/background, text/surface, text/secondary, text/accent, primary/surface) reach 4.5:1, light and dark; `primary` reaches 4.5:1 with white or dark text (the header band, W8); the site's ink and muted ink reach 4.5:1 on `secondary` (page background) and `accent` (sand band). |
| `published-changed`, `published-deleted` | error | With `--base <ref>`: published weeks in `<ref>` are unchanged except appended `corrections[]`. |
| `verification` | warning | `corroborated` cites two independent sites; an item citing an official source is marked `official`. |
| `listing-url` | warning | Sources are an item's own page, not a home, index, listing or schedule page (`/events`, `…-schedule`). |
| `slug-title`, `id-date` | warning | Id words appear in the title; the id ends with the start date. Skipped for ids an earlier week uses (stable ids win, C5). |
| `priorities` | warning | Priority ranks run 1…n. |
| `prompt-version` | warning | `promptVersion` matches `prompts/VERSION` (when that file exists). |
| `category-changed` | warning | A reused id keeps its category across weeks. |
| `prose-time` | warning | Times in text (not data fields, not `validationSummary`) are 24-hour with two-digit hours: no "p.m.", no "2:00". |
| `coverage-mismatch` | warning | A coverage answer matches the items: "included" has a matching item active in the period; "none-announced" has none. |

Every rule has a fixture in `tests/fixtures/invalid/` (a patch on a valid base plus the expected message), except a few covered by unit tests (`validate.test.ts`).

## JSON Schema export

`schema/week.schema.json` (draft 2020-12) carries the shapes, enums, required fields and string patterns. Value checks done in code (real calendar dates, valid IANA zones, parseable URLs) are not in it, so the validator stays the final authority. Shared parts are named `$defs` (`TimePoint`, `Window`, `Event`, `PokemonRef`, …).
