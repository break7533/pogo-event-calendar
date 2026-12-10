# Content model

The data model is spec §8. The source of truth is the Zod code in `src/content/schema/`; types are inferred from it (`Week`, `Event`, `Season`, …).

## Files

| Path | Schema | Notes |
|---|---|---|
| `content/weeks/<startsOn>.json` | `WeekSchema` (`week.ts`) | One per briefing, Sunday → following Sunday. Never moved or deleted. |
| `content/seasons/<id>.json` | `SeasonSchema` (`season.ts`) | Changed only by manual PR; merging = approval (spec §9). |
| `schema/week.schema.json` | generated | `npm run schema`. A test fails when it is out of date. |
| `src/content/categories.ts` | — | Category ids, labels, Lucide icon names. The schema enum is derived from it. |

## What the schema checks

- **Shape:** every object is strict, so unknown or misspelled keys are errors. Required vs optional follows spec §8.
- **Field formats:** kebab-case ids; `YYYY-MM-DD`, `YYYY-MM-DDTHH:MM`, `YYYY-MM`, `HH:MM`, checked as real dates and times; IANA zones (no raw offsets); https URLs; `#RRGGBB` colors; UTC timestamps ending in `Z`.
- **Enums:** categories, verification levels, statuses, coverage areas (all 17 required) and the other enum fields.
- **Small limits:** at most 3 highlights (ranks 1–3) and 3 featured events; daily hours must differ.

## What the validator checks (F5, `npm run validate`)

Rules across fields or files: filename = `id`; `startsOn` is a Sunday and `endsOn` = `startsOn` + 7; unique ids; every reference resolves; windows are ordered (`isWindowOrdered`); sources required for published items; `official` needs an official source; season ids exist; theme contrast; published weeks unchanged except `corrections[]`; plus the warnings in spec §8.

## JSON Schema export

`schema/week.schema.json` (draft 2020-12) carries the shapes, enums, required fields and string patterns. Value checks done in code (real calendar dates, valid IANA zones, parseable URLs) are not in it, so the validator stays the final authority. Shared parts are named `$defs` (`TimePoint`, `Window`, `Event`, `PokemonRef`, …).
