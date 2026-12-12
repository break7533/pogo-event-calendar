# Publishing

How a weekly briefing gets from the `/weekly` run to the site (spec §10). Phases still to come are marked.

## Flow

1. **`/weekly`** (Claude Code skill, `.claude/skills/weekly/SKILL.md`, C5; the user starts it on Sundays):
   - **Research** (`prompts/weekly-task.md`): reads last week's file and the season files, researches the week page by page, keeps a research log in `.weekly/<id>-log.md` and writes `content/weeks/<id>.json`.
   - **Local checks** (`npm run check-week -- <id> --log …`): the same validation, research-log, link and Leek Duck checks CI runs, plus the auto-merge decision CI would reach.
   - **Review** (`prompts/weekly-review.md`, Stages 1 and 2): fixes what the checks found, then always reviews: fact check of highlights, featured events and deadlines, official sources for single-source items, rotation gaps, stable ids, completeness against the Leek Duck list, editorial consistency. It ends with one `Reviewed by the weekly review: …` line in `validationSummary.warnings`.
   - **Delivery**: branch `week/<id>-<HHMM>`, one commit adding the file, PR labelled `weekly-auto` with the research log in the body. Typing `/weekly` is the approval for this push and PR.
   - **CI** (`prompts/weekly-review.md`, Stage 3): waits for the PR report on the latest commit; if it does not say the PR merges, fixes the file on the same branch (at most three rounds).
2. **CI** (`.github/workflows/ci.yml`, on every PR and every push to it):
   - **Checks**: typecheck, lint, test, `npm run validate` (with `--base origin/<base>`, so published weeks stay unchanged), build, browser tests.
   - **PR helpers**: guard label, link check, Leek Duck check, preview comment (below), auto-merge decision.
3. **Auto-merge** (S2): only `weekly-auto` PRs with every check green and the review line. Everything else waits for a human.
4. **Deploy** (S1, `.github/workflows/deploy.yml`): GitHub Pages from `main`, after every merge (see "Deploy" below).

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

## Leek Duck check (`src/ci/leekduck.ts`, C5)

Leek Duck's events list (`https://leekduck.com/events/`) is the most complete calendar there is. PR helpers fetches it once per run (when a week changed) and parses it as data. Every entry the week should cover is looked up in the file:

- entries active in the period: an event or a rotation entry with overlapping days and matching names;
- entries starting after the period, up to `endsOn` + 35 days: a news item (GO Tours and GO Fests at any distance);
- GO Battle League entries: a league entry starting the same day that names every league;
- raid entries that name no boss: any raid pool starting the same day.

An entry with no match is a `leekduck-missing` warning, unless `validationSummary.warnings` explains it with `Leek Duck: left out <title>: <reason>.` (routine items far ahead, for example). The `season` type is never asked for. If the list cannot be read, the report says "not checked" (`leekduck-unchecked`) and the PR does not auto-merge; re-running the PR helpers job tries again.

## Preview comment (`src/ci/report.ts`)

One sticky comment per PR (marker `<!-- go-field-guide-pr-report -->`), updated on every push. It is posted only when the PR touches `content/`; every PR still gets the report in the job summary. Per changed week:

- validation result and issues, including `research-log` warnings (dated ids named in the PR body's research log that the file lacks; the body is read as data) and `leekduck-missing` warnings, link check result and the links needing attention;
- overview: intro, item counts, verification counts, season status, highlights;
- **compared with the previous published week**: new, continuing (and which ones matched by identity rather than id), news that is now an event or rotation pool ("moved"), and items not carried over, flagged when they are still running ("omitted?"), except news that starts after the news window (`endsOn` + 35 days; GO Tours are still flagged);
- coverage table (all 17 areas), and the events, rotations, news and deadlines in the site's date format;
- the file's own unresolved items and warnings.

## Trust model

- The PR helpers job holds a write token (labels, comments). It runs the **base** branch's code and reads the PR head only as data, so a PR cannot change the code that judges it.
- `/weekly` runs with the user's own git and `gh` credentials, so the PR is the user's. The skill's rules limit it to the week file on its own branch; it never merges, and a PR that changes anything else is labelled `manual` by the guard.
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
  - the Leek Duck list was read and every entry is covered or explained (0 `leekduck-missing`);
  - the week file has the review line (`Reviewed by the weekly review…`; the older `Reviewed by the weekly fix task…` and `Fixed after review by the weekly fix task…` still count).
- The decision is in the PR report ("**Auto-merge:** merges once Checks passes" or "no; waiting for or blocked by: …").
- The `automerge` job in `ci.yml` runs after Checks and PR helpers pass. It runs no PR code, merges only the checked commit (`--match-head-commit`), and starts `deploy.yml` and `season.yml` on `main`, since a merge made with the Actions token triggers no other workflow.
- Branches ending in `-dryrun` get the full decision but never merge (S2 test PRs).
- Anything else (prompt edits, a red or unreviewed PR, season PRs) waits for a human.
- A change to the decision (`src/ci/`, `scripts/pr-report.ts`) applies only to PRs opened after it is merged, since PR helpers runs the base branch's code.
- **Bot PRs:** GitHub holds CI on PRs opened by GitHub Actions (season proposals) until a person clicks "Approve workflows to run" on the PR. `season.yml` also starts `ci.yml` on the branch, which validates the file but is not shown in the PR's checks.

## Deploy (S1)

- `.github/workflows/deploy.yml` runs on every push to `main` (merges by a person), on manual runs (Actions → Deploy → Run workflow), and when the `automerge` job starts it after merging a weekly PR. It runs `main`'s own code only.
- Job **Build** (read-only token): `npm ci`, `npm run validate`, `npm run build`, then uploads `build/client` (prerendered pages at the site root, `404.html` as the fallback) as the Pages artifact.
- Job **Deploy** (`pages: write`, `id-token: write`, environment `github-pages`): publishes the artifact with `actions/deploy-pages`. One deployment at a time (`concurrency: pages`); a newer run waits.
- Repo setting needed (user): Settings → Pages → Build and deployment → Source: **GitHub Actions**.
- Site: <https://break7533.github.io/pogo-event-calendar/>.
