# Prompts

| File | Task | Purpose |
|---|---|---|
| `weekly-task.md` | **Weekly research** (scheduled, Sundays) | Research → JSON → one pull request adding `content/weeks/<PERIOD_START>.json`. |
| `weekly-fix.md` | **Weekly fix** (scheduled a few minutes later) | Reads the CI report on that PR; if validation failed, fixes the file on the same branch. |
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

Verified in C3 (2026-12-10): a **scheduled** task with this connector opened the PR by itself, with **no approval pauses**, and the full prompt (about 18,000 characters) fit; prompt 2 (about 20,000) fit too. Prompt 3 is about 22,000 characters; check it still fits.

### 3. The two scheduled tasks

| Task | Schedule (Europe/Lisbon) | Text | Tools |
|---|---|---|---|
| Weekly research | Sundays 10:00 (S4) | `weekly-task.md` | web search + GitHub connector |
| Weekly fix | the same day, **5 minutes later** | `weekly-fix.md` | GitHub connector (web search only for replacing a listing URL) |

The 5 minutes have to cover the research task's own run time plus about 2.5 minutes of CI. If the fix task runs too early, it replies "CI not finished" and changes nothing; the PR then waits for a human. If that keeps happening, move the fix task later.

### Fallback (connector unavailable)

The research task attaches the JSON instead (Delivery step 6). On GitHub: create a branch `week/<start>-manual` → **Add file → Upload files** → `content/weeks/<start>.json` → commit → open a PR into `main`. CI handles it the same way.
