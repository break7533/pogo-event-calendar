# Probe fixtures

Copies of the schema probe runs (spec §16), upgraded to the current schema and used by tests. Originals stay untouched in `../source/`. Content is unchanged except for the mechanical steps below.

| File | Origin | Steps |
|---|---|---|
| `probe-v1-2026-12-13.json` | `source/probe-v1-2026-12-13.rtf.json` | RTF → text with `textutil -convert txt`, U+2028 → newline. Removed 20 `change` fields. 8 moves got `method`: `"evolve"` when `from` ≠ `to`, `"raid"` (and `to` removed) when equal. 2 `league` strings split on `"; "` into `leagues`. Added `validationSummary.coverage` with every area `"not-verified"` (the field did not exist). Added `"promptVersion": "probe-v1"`. |
| `probe-v2-2026-12-06.json` | `source/probe-v2-2026-12-06.json` | Removed 10 `change` fields. Added `validationSummary.coverage` (all `"not-verified"`) and `"promptVersion": "probe-v2"`. |
| `probe-v3-2026-12-06.json` | `source/probe-v3-2026-12-06.json` | Removed 18 `change` fields. Added `"promptVersion": "probe-v3"`. |
| `run-c3-2026-12-06.json` | PR #7: the first scheduled ChatGPT run (prompt 1, 2026-12-10) | None. The file exactly as the task committed it. |
| `run-c4-2026-12-06.json` | PR #10: prompt 2 after the fix task's commit (2026-12-10) | None. The file as it stood when CI went green. |

Expected validator results (`src/content/validate/validate.test.ts`):

- **v3:** no errors; two schedule or overview pages cited (warnings).
- **v2:** one warning (a listing page cited as a source).
- **C3 run:** 4 errors (3 events and 1 rotation entry after the period) and 5 warnings (a lineup-based id, a month-only id, two schedule pages, a GO Pass coverage answer with no GO Pass item); everything its own review found.
- **C4 run:** no errors; 4 `rotation-gap` warnings (the raid, Mega, Max Battle and GO Battle League pools before their mid-week changes). Also incomplete in ways no rule catches (missing Winter Holiday, Chingling Hatch Day, Tropical Paradise end, GO Battle Thursday).
- **v1:** the errors found by hand in spec §16: 3 references to a GO Pass that is not defined, a news item active during the period, and a season id with a date suffix. Warnings include the Chimecho/Chingling id mismatch.
