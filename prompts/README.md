# Prompts

The weekly run is the `/weekly` skill in Claude Code (`.claude/skills/weekly/SKILL.md`, C5). The user
starts it on Sundays; it follows these prompts.

| File | Stage | Purpose |
|---|---|---|
| `weekly-task.md` | **Research** | Research → JSON → `content/weeks/<PERIOD_START>.json`, then one pull request adding that file (Delivery). |
| `weekly-review.md` | **Review and fixes** | Stage 1 fixes what `npm run check-week` lists, Stage 2 always reviews (fact check, official sources, rotation gaps, ids, completeness, editorial consistency) and adds the review line, Stage 3 fixes what CI's PR report lists. |
| `VERSION` | — | Prompt version. The week JSON's `promptVersion` must match it; CI warns when it does not. |

## Changing the prompts

1. Edit the prompt. Bump `VERSION` and the version in both prompts (title line; in `weekly-task.md` also the fixed values and the PR body). `tests/prompt.test.ts` fails when they disagree, when the category or coverage lists drift from the code, or when `weekly-review.md` no longer quotes the CI report the way `src/ci/report.ts` prints it.
2. Schema changes and prompt changes go in the same PR (spec §13).
3. The skill reads the prompts from the repo, so a merged change applies to the next run. Nothing to copy anywhere.

## Running it

- `/weekly` on a Sunday researches that Sunday's week. On another day it proposes the coming Sunday and asks.
- `/weekly 2026-12-13 dryrun` runs a test on a `week/<id>-<HHMM>-dryrun` branch: full CI decision, never merged.
- `npm run check-week -- <id> --log .weekly/<id>-log.md` runs CI's checks on the local file: validation, research log, links, the Leek Duck list, and the auto-merge decision. It needs the network (sandbox off).
- The research log and PR body stay in `.weekly/` (git-ignored).
- Typing `/weekly` is the approval to push the week branch and open its PR. The skill never merges: the `automerge` job does, when the PR report says so.

## History (ChatGPT tasks, C3–C4)

C3 and C4 ran the same prompts as two ChatGPT scheduled tasks (research, then fix and review an hour later) through a GitHub MCP connector. Scored with `npm run score` against the 22 items known for week 2026-12-06 (`tests/fixtures/probe/`):

- Scheduled runs of prompts 1–3 took under a minute and found 15–19 of 22, with guessed URLs (404s) in one run. The same prompt in a normal chat took about 15 minutes and found 22 of 22.
- The **Working method** section (no time limit, open pages instead of snippets, never guess URLs, research log in the PR body) brought the scheduled run to 22 of 22 with 49 of 49 links resolving.
- The review stage then filled a rotation gap, upgraded sources and added caveats, but half-converted 12 prose times; prompt 4 spells the conversion out, and CI's `prose-time` warning now catches it.
- The simulated Sunday run of prompt 4 (PR #41, week 2026-12-13, closed) found 38 of 42 known items but missed three Leek Duck entries and duplicated two items across weeks under new ids. That led to C5: the run moved to Claude Code, with stable ids, the Leek Duck check and the review in one session.

The tasks and the connector were removed (2026-12-12).
