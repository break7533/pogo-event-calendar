# Probe fixtures

Real model output for the week 2026-12-06 → 2026-12-13 (plus v1, which used 2026-12-13): the schema probe runs (spec §16) and the prompt-tuning runs of C3/C4. Used by tests and by `npm run score`. Originals of v1–v3 stay untouched in `../source/`. Content is unchanged except for the steps listed.

| File | Origin | Steps |
|---|---|---|
| `probe-v1-2026-12-13.json` | `source/probe-v1-2026-12-13.rtf.json` | RTF → text with `textutil -convert txt`, U+2028 → newline. Removed 20 `change` fields. 8 moves got `method`: `"evolve"` when `from` ≠ `to`, `"raid"` (and `to` removed) when equal. 2 `league` strings split on `"; "` into `leagues`. Added `validationSummary.coverage` with every area `"not-verified"` (the field did not exist). Added `"promptVersion": "probe-v1"`. |
| `probe-v2-2026-12-06.json` | `source/probe-v2-2026-12-06.json` | Removed 10 `change` fields. Added `validationSummary.coverage` (all `"not-verified"`) and `"promptVersion": "probe-v2"`. |
| `probe-v3-2026-12-06.json` | `source/probe-v3-2026-12-06.json` | Removed 18 `change` fields. Added `"promptVersion": "probe-v3"`. |
| `run-c3-2026-12-06.json` | PR #7: the first scheduled ChatGPT run (prompt 1, 2026-12-10) | None. |
| `run-c4-2026-12-06.json` | PR #10: prompt 2, scheduled, after the fix task's commit | None. |
| `run-chat-p3-2026-12-06.json` | PR #13: prompt 3 in a normal chat (about 15 minutes) | Re-indented with 2 spaces (it was one line). |
| `run-chat-v3-2026-12-06.json` | The v3 probe prompt in a normal chat (file attachment) | Re-indented with 2 spaces. No `promptVersion` (the v3 prompt did not ask for it). |
| `run-c4-scheduled-2026-12-06.json` | PR #16, research commit: scheduled, prompt 3 + "Working method" | None. |
| `run-c4-reviewed-2026-12-06.json` | PR #16, after the fix task's review commit | None. Contains 12 half-converted prose times ("2:00–17:00"). |
| `baseline-2026-12-06.json` | `run-c4-reviewed`, curated | The 12 half-converted prose time ranges corrected by hand, each checked against the research commit's 12-hour original; a note added to `validationSummary.warnings`. **The best known week file**: 22/22 known items, no validator issues. |
| `known-items-2026-12-06.json` | Hand list | The 22 items known to exist that week, as regexes, for `npm run score`. |

Expected validator results (`src/content/validate/validate.test.ts`; `prose-time` warnings left out except where stated):

- **baseline:** no issues at all.
- **C4 reviewed:** exactly 13 `prose-time` warnings, one for each half-converted time.
- **v3:** no errors; two schedule or overview pages cited and the Sunday Max Battle pool missing (warnings).
- **v2:** a listing page cited and two pools before mid-week changes missing (warnings).
- **C3 run:** 4 errors (3 events and 1 rotation entry after the period) and the warnings its own review found (lineup-based id, month-only id, schedule pages, GO Pass coverage, 4 rotation gaps).
- **C4 run:** no errors; 4 `rotation-gap` warnings. Also incomplete in ways no rule catches (no Winter Holiday, Chingling Hatch Day, Tropical Paradise end).
- **v1:** the errors found by hand in spec §16: 3 references to a GO Pass that is not defined, a news item active during the period, and a season id with a date suffix.

Score of every run: `npm run score -- --known tests/fixtures/probe/known-items-2026-12-06.json tests/fixtures/probe/probe-*.json tests/fixtures/probe/run-*.json tests/fixtures/probe/baseline-*.json`.
