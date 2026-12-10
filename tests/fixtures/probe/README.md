# Probe fixtures

Copies of the schema probe runs (spec §16), upgraded to the current schema and used by tests. Originals stay untouched in `../source/`. Content is unchanged except for the mechanical steps below.

| File | Origin | Steps |
|---|---|---|
| `probe-v1-2026-12-13.json` | `source/probe-v1-2026-12-13.rtf.json` | RTF → text with `textutil -convert txt`, U+2028 → newline. Removed 20 `change` fields. 8 moves got `method`: `"evolve"` when `from` ≠ `to`, `"raid"` (and `to` removed) when equal. 2 `league` strings split on `"; "` into `leagues`. Added `validationSummary.coverage` with every area `"not-verified"` (the field did not exist). Added `"promptVersion": "probe-v1"`. |
| `probe-v2-2026-12-06.json` | `source/probe-v2-2026-12-06.json` | Removed 10 `change` fields. Added `validationSummary.coverage` (all `"not-verified"`) and `"promptVersion": "probe-v2"`. |
| `probe-v3-2026-12-06.json` | `source/probe-v3-2026-12-06.json` | Removed 18 `change` fields. Added `"promptVersion": "probe-v3"`. |

Expected validator results (`src/content/validate/validate.test.ts`):

- **v3:** no issues.
- **v2:** one warning (a listing page cited as a source).
- **v1:** the errors found by hand in spec §16: 3 references to a GO Pass that is not defined, a news item active during the period, and a season id with a date suffix. Warnings include the Chimecho/Chingling id mismatch.
