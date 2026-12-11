# Prompts

| File | Task | Purpose |
|---|---|---|
| `weekly-task.md` | **Weekly research** (scheduled, Sundays) | Research → JSON → one pull request adding `content/weeks/<PERIOD_START>.json`. |
| `weekly-fix.md` | **Weekly fix and review** (scheduled about an hour later) | Reads the CI report on that PR, fixes what failed, then always reviews: fact check, official sources, rotation gaps, editorial consistency. One commit with a review line. |
| `VERSION` | — | Prompt version for both tasks. The week JSON's `promptVersion` must match it; CI warns when it does not. |

## Changing the prompts

1. Edit the prompt. Bump `VERSION` and the version in both prompts (title line; in `weekly-task.md` also the fixed values and the PR body). `tests/prompt.test.ts` fails when they disagree, when the category or coverage lists drift from the code, or when `weekly-fix.md` no longer quotes the CI report the way `src/ci/report.ts` prints it.
2. Schema changes and prompt changes go in the same PR (spec §13).
3. After merging, paste the new text into the ChatGPT tasks. Each task keeps its own copy; CI's `prompt-version` warning shows when the research task's copy is stale.

## Setup

### 1. Fine-grained token (GitHub)

GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token:

- **Repository access:** only `pogo-event-calendar`.
- **Repository permissions:** Contents: **Read and write** · Pull requests: **Read and write** · Metadata: Read-only (automatic). Everything else **No access**, in particular **Workflows**, so the token can never change `.github/workflows/`.
- If the fix task cannot read the PR's comments, also grant Issues: **Read-only** (PR comments go through the issues API).
- Expiration: 90 days; set a reminder to renew. Keep the token only in the connector settings.

### 2. GitHub connector in ChatGPT

A custom connector (developer mode) for GitHub's MCP server, `https://api.githubcopilot.com/mcp/`, authenticated with the token. The research task needs `create_branch`, `create_or_update_file` and `create_pull_request`; the fix task also reads pull requests, their comments and files.

Verified in C3 (2026-12-10): a **scheduled** task with this connector opened the PR by itself, with **no approval pauses**. Prompts up to about 24,000 characters (prompt 4) fit.

### 3. The two scheduled tasks

| Task | Schedule (Europe/Lisbon) | Text | Tools |
|---|---|---|---|
| Weekly research | Sundays 10:00 (S4) | `weekly-task.md` | web search + GitHub connector; strongest model, highest effort |
| Weekly fix and review | the same day, **about 60 minutes later** | `weekly-fix.md` | web search + GitHub connector |

The gap has to cover the research run (10–20 minutes when it actually researches) plus about 2.5 minutes of CI. If the fix task runs too early, it replies "CI not finished" and changes nothing; the PR then waits for a human.

### What made the scheduled runs good (C4, 2026-12-11)

Scored with `npm run score` against the 22 items known for week 2026-12-06 (`tests/fixtures/probe/`):

- Scheduled runs of prompts 1–3 took under a minute and found 15–19 of 22, with guessed URLs (404s) in one run. The same prompt in a normal chat took about 15 minutes and found 22 of 22.
- The **Working method** section (no time limit, open pages instead of snippets, never guess URLs, research log in the PR body) brought the scheduled run to 22 of 22 with 49 of 49 links resolving.
- The review stage then filled a rotation gap, upgraded sources and added caveats, but half-converted 12 prose times; prompt 4 spells the conversion out, and CI's `prose-time` warning now catches it.

### Fallback (connector unavailable)

The research task attaches the JSON instead (Delivery step 6). On GitHub: create a branch `week/<start>-manual` → **Add file → Upload files** → `content/weeks/<start>.json` → commit → open a PR into `main`. CI handles it the same way.
