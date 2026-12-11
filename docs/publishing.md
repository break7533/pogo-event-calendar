# Publishing

How a weekly briefing gets from the ChatGPT task to the site (spec §10). Phases still to come are marked.

## Flow

1. **Research task** (ChatGPT, `prompts/weekly-task.md`): researches the week, then through the GitHub connector creates `week/<id>-<HHMM>`, commits `content/weeks/<id>.json` and opens a PR. Nothing else.
2. **CI** (`.github/workflows/ci.yml`, on every PR and every push to it):
   - **Checks**: typecheck, lint, test, `npm run validate` (with `--base origin/<base>`, so published weeks stay unchanged), build, browser tests.
   - **PR helpers**: guard label, link check, preview comment (below).
3. **Fix and review task** (ChatGPT, `prompts/weekly-fix.md`, about an hour later; added in C4): finds the week's PR and reads the report comment. It goes on only if the report checked the PR's latest commit (otherwise CI is not done and it stops). Stage 1 fixes what CI listed; stage 2 always runs, even on a green PR: fact check of highlights, featured events and deadlines, official sources for single-source items, rotation gaps, and editorial consistency (24-hour times, news categories, no routine far-future items). It always makes one commit on the same branch, with a `Reviewed by the weekly fix task: …` line in `validationSummary.warnings`, and stops if that line is already there. It never merges, closes, comments, or touches other files, so the PR still adds exactly one file and stays `weekly-auto`; CI then runs again.
   - **Auto-merge (S2):** see "Auto-merge" below. A green research PR does not merge before the fix task's review line is in the file.
4. **Auto-merge** (S2): only `weekly-auto` PRs with every check green. Everything else waits for a human.
5. **Deploy** (S1): GitHub Pages from `main`.

## Guard (`src/ci/guard.ts`)

`weekly-auto` only when the PR changes exactly one file, and that file:

- is added (not modified, deleted or renamed),
- is `content/weeks/<YYYY-MM-DD>.json` for a Sunday,
- does not already exist on the base branch (that week is not published yet).

Everything else is `manual`, with the reasons in the report. This covers code, seasons, corrections to a published week, and a second PR for the same week. Closing duplicate PRs automatically comes with S2.

## Link check (`src/ci/links.ts`)

Every source URL of each changed week (and season) file gets a `HEAD` request, then `GET` if `HEAD` is refused.

- 2xx/3xx: ok.
- **404/410: broken. The PR helpers job fails.**
- Anything else (403, 429, 5xx, timeouts, network errors): warning only. Many sites block automated requests; for example, Pokémon GO Hub returns 403.

## Preview comment (`src/ci/report.ts`)

One sticky comment per PR (marker `<!-- go-field-guide-pr-report -->`), updated on every push. It is posted only when the PR touches `content/`; every PR still gets the report in the job summary. Per changed week:

- validation result and issues, including `research-log` warnings (dated ids named in the PR body's research log that the file lacks; the body is read as data), link check result and the links needing attention;
- overview: intro, item counts, verification counts, season status, highlights;
- **compared with the previous published week**: new, continuing (and which ones matched by identity rather than id), and items not carried over, flagged when they are still running ("omitted?");
- coverage table (all 17 areas), and the events, rotations, news and deadlines in the site's date format;
- the file's own unresolved items and warnings.

## Trust model

- The PR helpers job holds a write token (labels, comments). It runs the **base** branch's code and reads the PR head only as data, so a PR cannot change the code that judges it.
- The connector's token can edit `content/` and `scripts/`, but not `.github/workflows/` (no Workflows permission), so it cannot change the workflow either.
- On the PR that first adds a helper, the base branch does not have it yet; the job notes this in its summary and skips.

## Season proposals (S3)

- Every week file carries the seasons the research task detected (`season.detected[]`: the current one and an announced next one), each with a `themeProposal` palette. The prompt does not change for this.
- `.github/workflows/season.yml` runs when a week file lands on `main`, and on a manual run (Actions → Season proposals → Run workflow). It runs `main`'s own code only.
- `scripts/propose-season.ts` reads the latest published week; every detected season without a file in `content/seasons/` gets `content/seasons/<id>.json` built from the proposal (`src/ci/season.ts`: dates, bonuses, cited sources, palette, rationale as `contrastNotes`).
- The workflow pushes `season/<id>`, opens a PR labelled `season-proposal` (body: sources, palette table with the validator's contrast pairs, rationale, checklist) and starts `ci.yml` on that branch, because PRs opened with the Actions token trigger no workflows. It skips a season when that branch or any earlier PR for it (open, closed or merged) exists.
- Season PRs are never merged automatically. Review the dates, sources and palette, edit the branch if needed, and merge. The palette applies from the season's start date (W6).
- The weekly PR report marks each detected season "known" or "new".
- Repo setting needed (done): "Allow GitHub Actions to create and approve pull requests".

## Auto-merge (S2)

- The PR helpers job (base branch code, PR head as data) decides with `src/ci/automerge.ts`. A weekly PR merges only when all of these hold:
  - it is labelled `weekly-auto` and comes from a `week/…` branch in this repo;
  - it has 0 validation errors, 0 broken links and 0 `research-log` warnings;
  - the week file has the fix task's review line (`Reviewed by the weekly fix task…` or `Fixed after review by the weekly fix task…`).
- The decision is in the PR report ("**Auto-merge:** merges once Checks passes" or "no; waiting for or blocked by: …").
- The `automerge` job in `ci.yml` runs after Checks and PR helpers pass. It runs no PR code, merges only the checked commit (`--match-head-commit`), and starts `season.yml` on `main`, since a merge made with the Actions token triggers no other workflow. S1 adds the deploy there.
- Branches ending in `-dryrun` get the full decision but never merge (S2 test PRs).
- Anything else (prompt edits, a red or unreviewed PR, season PRs) waits for a human.
- **Bot PRs:** GitHub holds CI on PRs opened by GitHub Actions (season proposals) until a person clicks "Approve workflows to run" on the PR. `season.yml` also starts `ci.yml` on the branch, which validates the file but is not shown in the PR's checks.

