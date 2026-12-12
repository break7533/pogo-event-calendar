# CLAUDE.md

GO Field Guide: unofficial Pokémon GO weekly briefing + event calendar. Static React/TS site on GitHub Pages; content is JSON in this repo. Full spec: `docs/spec.md`.

## Start of every session

1. Read this file.
2. Read `docs/roadmap.md` and find the next unchecked phase.
3. Read that phase in `docs/spec.md` §12, plus the sections it relies on.
4. Work on that one phase only.

## Phase rules (stop-safe)

- One phase = one branch `phase/<id>-<slug>` (e.g. `phase/f3-time`), merged into `main` with `git merge --no-ff` once `typecheck`, `lint`, `test` and `build` pass. From C1 on, the branch goes through a PR with CI green.
- Every phase ends in a working state: nothing half-wired, no failing checks, no partly enabled automation.
- Switches are flipped last, each in its own phase: deploy (S1), auto-merge (S2), season PRs (S3), schedule (S4). Until then nothing runs unattended.
- Tick the phase in `docs/roadmap.md` with a one-line note, on the phase branch.
- Order: F → (C and W, either order or interleaved) → S. Within a track, go in order.

## Always ask first

- Before every push, merge or PR creation. Exception: a `/weekly` run pushes its `week/…` branch and opens its PR without asking (the user typing `/weekly` is the approval); it never merges.
- Before any GitHub setting change (visibility, Pages, rulesets, Actions permissions). The user makes these changes.
- Before touching a published file in `content/weeks/` (only `corrections[]`, via manual PR) or anything in `content/seasons/`.

## Stack and commands

- Node 26 (`.nvmrc`), npm. React 19, React Router v8 framework mode (`ssr: false` + `prerender: true`), Vite 8, TypeScript 6.0, Zod 4, CSS Modules + custom properties, lucide-react, self-hosted Fraunces + Inter (`@fontsource-variable`), Vitest 5 + Testing Library (jsdom), Playwright + axe (Chromium), ESLint 10 + typescript-eslint.
- Stay on TypeScript 6.0 until typescript-eslint supports TS 7 (its peer range is `<6.1`).
- `npm run dev | build | preview | test | test:watch | test:e2e | lint | typecheck | schema | validate`. `typecheck` runs `react-router typegen` first. `test:e2e` needs `npm run build` first. Scripts in `scripts/` run with plain `node scripts/<name>.ts`.
- Base path `/pogo-event-calendar/`, set once as `basename` in `react-router.config.ts`; `vite.config.ts` reads it.
- `src/app/routes.ts` adds `/weeks/:id` and `/seasons/:id` only when their content exists: with `ssr: false` every route with a loader needs at least one prerendered page. Those two route modules declare their types by hand (no `+types`).
- Prerendered pages are written under `build/client/pogo-event-calendar/`. A `buildEnd` hook (`scripts/hoist-prerendered.ts`) moves them to `build/client/`, and the SPA fallback becomes `404.html`. `build/client` is the Pages artifact.
- `vite preview` behaves like GitHub Pages (`scripts/pages-preview.ts`): `/dir` → 301 `/dir/`, unknown paths → `404.html` with status 404. Without it the preview serves the home HTML for `/dir` and the page hydrates twice.

## UI (spec §7, §11)

- Design tokens are CSS custom properties in `src/theme/tokens.css` (neutral, season fallback, status, type, space, layout, shape); `src/theme/tokens.test.ts` checks every text pair reaches 4.5:1. Components use CSS Modules and tokens only, no raw colors.
- Every route renders inside `SiteLayout` (skip link, header + primary nav, main, footer disclaimer), including the error boundary.
- Browser tests in `tests/e2e/*.spec.ts` run at 360/768/1280: one shell per page, no horizontal scroll, axe 0 serious/critical, keyboard order and focus ring. New pages get added to them. `routes.spec.ts` lists the content routes itself (`tests/e2e/content.ts`): a new static route goes into `ROUTES` there and into `tests/prerender.test.ts`.

## Code layout

- `src/app/` = React Router app directory: `root.tsx`, `routes.ts`, thin route modules in `src/app/routes/` (meta, loaders) that render page components from `src/pages/`.
- Other code goes in `src/{components,content,lib,theme}` (spec §11). Build/CI scripts in `scripts/`.
- Unit tests sit next to the code: `*.test.ts(x)`. `tests/` holds fixtures and cross-file tests only. Node-only tests start with `// @vitest-environment node`.
- Relative imports carry the file extension (`./zone.ts`, `./WeekPage.tsx`) and code uses erasable TypeScript only (no enums/namespaces), so `scripts/` can run under plain Node.

## Content schema (`docs/content-model.md`)

- `src/content/schema/` (Zod) is the source of truth for the JSON files; types are inferred from it. Objects are strict.
- After any schema change run `npm run schema` and commit `schema/week.schema.json`; a test fails when it is stale. Prompts change in the same PR as the schema (spec §13).
- Shape and field formats live in the schema; cross-field and cross-file rules live in the validator (`src/content/validate/`, CLI `npm run validate [-- --dir <root>] [-- --base <ref>]`).
- A new validator rule gets a fixture in `tests/fixtures/invalid/` (a JSON patch on a valid base plus the expected message) and a row in `docs/content-model.md`.
- Fixtures: `tests/fixtures/probe/` (cleaned probe runs), `tests/fixtures/seasons/` (fictional example season), `tests/fixtures/invalid/`, `tests/fixtures/weeks/2026-12-07.json` (dev fixture from the preview briefing, next to its `.preview.md` copy). Test helpers in `tests/support/`.
- Prompt runs are compared with `npm run score -- --known tests/fixtures/probe/known-items-2026-12-06.json <files…>`; `tests/fixtures/probe/baseline-2026-12-06.json` is the best known week file.
- Changing the dev fixture means updating `docs/fixture-coverage.md` too; `tests/fixture-coverage.test.ts` fails on any unmapped line or broken path.

## CI and PRs (`docs/publishing.md`)

- `.github/workflows/ci.yml`: job **Checks** (runs the PR's code, read-only token) and job **PR helpers** (guard label, link check, Leek Duck check, sticky preview comment; write token for labels/comments only).
- PR helpers run the **base** branch's `scripts/pr-report.ts` and `src/ci/` against the PR head as data. Never change that job to run code from the PR head.
- A change to `src/ci/` or `scripts/pr-report.ts` only takes effect on PRs opened after it is merged. To test one before merging, open a throwaway PR whose base is the phase branch.
- Actions are pinned by commit SHA with the version in a comment.
- `ci.yml` job **Auto-merge** (S2) merges a `weekly-auto` PR only when PR helpers' decision says so (`src/ci/automerge.ts`: no errors, no broken links, no `research-log` warnings, Leek Duck list read with nothing missing, the review line); it runs no PR code. Branches ending in `-dryrun` never merge.
- `.github/workflows/deploy.yml` (S1) builds `main` and publishes `build/client` to GitHub Pages, on pushes to `main`, manual runs, and a dispatch from the Auto-merge job after each automatic merge.
- `.github/workflows/season.yml` (S3) proposes `content/seasons/<id>.json` for a new detected season as a `season-proposal` PR, on merges to `main` and manual runs; it never merges.

## Weekly run (`/weekly`, C5)

- `.claude/skills/weekly/SKILL.md`: the user runs `/weekly` on Sundays (`/weekly <id> dryrun` for a test). It follows `prompts/weekly-task.md` (research, delivery) and `prompts/weekly-review.md` (review, CI fixes), and changes only `content/weeks/<id>.json` on its own branch. Research log and PR body go to `.weekly/` (git-ignored).
- `npm run check-week -- <id> [--log <file>]` runs CI's checks on the local file (validation, research log, links, Leek Duck list) and prints the auto-merge decision. Needs the sandbox off (network).
- Leek Duck check (`src/ci/leekduck.ts`): every Leek Duck entry for the period and the 35-day news window needs an item or a `Leek Duck: left out <title>: <reason>.` line in `validationSummary.warnings`. Fixture `tests/fixtures/leekduck/`.
- Ids that an earlier week uses are stable: the `slug-title` / `id-date` warnings skip them.

## Times (`docs/time-semantics.md`)

- All date/time logic goes through `src/lib/time`. Its functions take the viewer zone and `now` as arguments; only `getViewerTimeZone()` reads the environment.
- ESLint bans `Date` methods that use the machine zone (`getHours`, `toLocaleString`, …). Tests run with `TZ=Pacific/Chatham`.
- Display format is fixed for every viewer: day-first, 24-hour ("Sun 13 Dec · 14:00–17:00").

## Conventions

- US English everywhere (code, docs, content).
- Commit messages: Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `ci:`, `content:`).
- No official artwork stored in the repo (v1). Link to official pages instead.

## Content invariants (spec §4, §8)

- Weeks: `content/weeks/<id>.json`; `id` = `startsOn` = a Sunday; `endsOn` = `startsOn` + 7.
- Published weeks are immutable except `corrections[]`. History is never moved or deleted.
- Indexes (latest, prev/next, season table) are derived at build. Never add hand-kept index files.
- Times: `TimePoint` `local` by default; `zoned` only when the source names a zone. Never convert source times.
- `tests/fixtures/source/` is a backup of the dev investigation, kept as received: the preview Markdown and probe runs v1–v3 (v1 is RTF). No code or tests read it. F5 derives the real fixtures from it into `tests/fixtures/weeks/` and `tests/fixtures/probe/`. It may be removed later (open decision in `docs/roadmap.md`).

## Environment notes (Claude Code sandbox)

- TLS fails inside the sandbox (macOS keychain trust): `gh` (OSStatus -26276), `npm install` / `npm view` (`UNABLE_TO_GET_ISSUER_CERT_LOCALLY`). Run those unsandboxed.
- `git push` needs the sandbox off (SSH keys are not readable inside it). `git config` writes to `.git/config` also need it.
- Harmless sandbox noise: Node prints `failed to copy trust settings of system certificate`; the dev server logs `EMFILE` watcher errors (none outside the sandbox).
- The sandbox can't list or kill processes from earlier commands. Stop dev/preview servers in the same command that started them (`... & PID=$!; ...; kill $PID`).
- Playwright's Chromium crashes inside the sandbox (SIGTRAP): run `npm run test:e2e` unsandboxed.
- Vite 8 allows one `vite preview` per project: `npm run test:e2e` fails with "Found another Vite preview process" while the user's preview runs. Ask; never stop it unasked. Bind servers to `127.0.0.1`; `vite preview` on `localhost` may listen on IPv6 only.
- `origin` uses SSH: `git@github.com:break7533/pogo-event-calendar.git`. Repo-local `user.email` is the GitHub noreply address.
