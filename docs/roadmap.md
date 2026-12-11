# Roadmap

Phase checklist. Scope and acceptance criteria for each phase: [`spec.md` §12](spec.md#12-roadmap--acceptance-criteria-one-phase-at-a-time-each-approved-separately).
One phase per branch (`phase/<id>-<slug>`), merged into `main` with `--no-ff` once typecheck, lint, test and build pass; from C1 on, via PR with CI green. Tick the phase on its branch, with a one-line note.

Order: **F → (C and W, either order or interleaved) → S**. Within a track, go in order.

## Schema probe

- [x] **Probe v1–v3** (2026-12-10): schema stable for Track F. Findings in spec §16.

## Track F — Foundation (code only, nothing visible)

- [x] **F1 — Repo bootstrap**: README, `.gitignore`, `.nvmrc` (26), MIT `LICENSE`, `CLAUDE.md`, `docs/spec.md`, `docs/roadmap.md`, raw fixtures. Note: probe files renamed to `probe-v1-2026-12-13.rtf.json` (RTF), `probe-v2-2026-12-06.json`, `probe-v3-2026-12-06.json`. Node 26 instead of the plan's 24 (24 is in maintenance LTS).
- [x] **F2 — App scaffold**: Vite + React + TS + React Router v8 (prerender, base path), placeholder page, ESLint, Vitest, npm scripts. Note: React Router 8 + TypeScript 6.0 instead of v7 / TS 7 (typescript-eslint supports TS <6.1). Prerender writes pages under the basename folder, so `scripts/hoist-prerendered.ts` (`buildEnd`) moves them to `build/client/` and the SPA fallback becomes `404.html` (pulled forward from W7). Preview checked: `/pogo-event-calendar/` 200 with prerendered HTML.
- [x] **F3 — Time library**: `TimePoint` parse/compare/format, local vs zoned, DST + zone edge tests. Note: `src/lib/time` (Intl, not Temporal), 76 tests, rules in `docs/time-semantics.md`. Fixed day-first 24-hour display for every viewer (user choice). Spec `Window` is `TimeWindow` in code. Ready for F4/F5: `isValidTimePoint`, `isValidDailyHours`, `isWindowOrdered`. Per-day timeline segments are left for W2.
- [x] **F4 — Content schema**: Zod schemas + types, `categories.ts`, `npm run schema` → `schema/week.schema.json`. Note: Zod 4, strict objects, 25 tests, `docs/content-model.md`. v3 probe parses; its cleaned copy is already in `tests/fixtures/probe/` (18 `change` fields dropped, `promptVersion` added, since it is required by spec §8 and the v3 prompt predates it). JSON Schema uses named `$defs` only; a test fails when the file is stale.
F5 (validator + fixtures) is split in two phases (user decision, 2026-12-10):
- [x] **F5a — Validator**: `npm run validate` with the spec §8 rules, `--base <ref>` immutability check, 22 invalid fixtures, cleaned v1 (RTF → JSON) and v2 probes. Note: v3 passes clean; v1 reproduces the errors found by hand in spec §16. Season files gained `sources[]` (spec gap: seasons cite `sourceIds` but had nowhere to define them). Rules and levels in `docs/content-model.md`.
- [x] **F5b — Preview fixture**: preview → `tests/fixtures/weeks/2026-12-07.json` (`contentStatus: fixture`), `docs/fixture-coverage.md` with 0 unmapped lines, and a test that enforces it. Note: 9 events, 5 rotations, 7 news, 10 deadlines; all times local, no sources (the preview has no URLs), validator clean. 179 lines mapped (131 data, 22 derived, 26 layout). The preview is copied next to the fixture (`2026-12-07.preview.md`) so tests never read `source/`.

## Track C — Content pipeline (no automation yet)

- [x] **C1 — CI checks (report only)**: `ci.yml` typecheck · lint · test · validate · build. Note: one `Checks` job on `pull_request` + `workflow_dispatch`, Node from `.nvmrc`, actions pinned by commit SHA (checkout v7.0.1, setup-node v7.2.0), read-only token without persisted credentials. On PRs, validate also runs `--base origin/<base>` (published weeks unchanged). Verified with a green PR and a deliberately red PR (closed).
- [x] **C2 — PR helpers**: link check, preview comment, guard label (`weekly-auto` / `manual`). No merging. Note: "PR helpers" job runs the base branch's code on the PR head as data (a PR cannot change its own judge); details in `docs/publishing.md`. Preview compares with the previous week (identityKey, `src/content/identity.ts`, reusable in W4). Duplicate-week PRs are labelled `manual`; closing them automatically moves to S2. Verified with throwaway PRs against the C2 branch: a week PR got `weekly-auto` + comment, a `src/` PR got `manual`.
- [x] **C3 — Weekly prompt + manual run**: `prompts/`, scoped PAT + GitHub MCP connector (user), one manual ChatGPT run. Verify: approval-pause behaviour on writes. Note: prompt 1 = Appendix B v3 + A2 changes + category rule. Run on 2026-12-10 as a **scheduled** task (not a manual chat): ChatGPT opened PR #7 by itself through the connector, **0 approval pauses**, the full prompt (about 18,000 characters) fit. Format exact (branch, one file, title, body). CI labelled it `weekly-auto` and went red on 3 events after the period; the user closed it. Content gaps: no official sources found ("only Tier 2 tracker sources were retrieved"), everything single-source, ids built from a lineup, GO Pass missing. The file is kept as `tests/fixtures/probe/run-c3-2026-12-06.json`.
- [ ] **C4 — Prompt tuning** (repeatable, optional). In progress: prompt 2 (explicit period edges, official post first, source types, coverage = matching item, ids from the title, a self-check to actually run). New fix task `prompts/weekly-fix.md` (user idea), 5 minutes after the research task: it fixes the CI-listed issues on the same branch, or stops when CI is not done. Validator: `rotation-outside-period` (error), `coverage-mismatch` and wider `verification` / `listing-url` warnings; the report names the commit it checked. Run 2 (PR #10, 2026-12-10, prompt 2 + fix task): fully unattended. The research PR had 10 schema errors (rotation-level attestation missing); the fix task added exactly those fields in one commit 3 minutes later and CI went green. Content much better (8 official sources, nothing outside the period, GO Pass included) but incomplete (pools before mid-week changes, Winter Holiday, Chingling Hatch Day, Tropical Paradise end, GO Battle Thursday missing). Closed, not merged; kept as `tests/fixtures/probe/run-c4-2026-12-06.json`. Iteration 3: prompt 3 (rotation attestation, rotations cover the whole period, completeness pass using the official and Leek Duck lists to find items, no year in slugs, deadline kinds) + `rotation-gap` warning. Runs #12–#16 (prompt 3, 2026-12-10/11): scheduled runs took under a minute and found 16–19 of 22 known items (one had 5 guessed URLs that returned 404); the same prompt in a normal chat (#13, about 15 minutes) found 22/22, so the scheduled setup was the cause, not the prompt length. Adding a "Working method" section (no time limit, open pages, never guess URLs, research log in the PR body) brought the scheduled run (#16) to 22/22 with 49/49 links ok (score about 8.5/10). The fix task became fix-and-review: on #16 it filled a rotation gap, upgraded 4 items to official and added 17 caveats, but half-converted 12 prose times. Iteration 4 (prompt 4): explicit time conversion, raid-boss changes are not routine news; validator `prose-time` warning; `npm run score` for comparing runs; #16 kept as the baseline fixture (`tests/fixtures/probe/baseline-2026-12-06.json`, times corrected). Waiting for: one scheduled run of both prompt-4 tasks (fix task about 60 minutes after research).

## Track W — Website

- [x] **W1 — Design system + shell**: tokens, fonts, neutral theme, layout, nav, footer, empty pages. Note: tokens in `src/theme/tokens.css` (every text pair ≥ 4.5:1, tested), Fraunces (opsz) + Inter self-hosted, `SiteLayout` with skip link, header + mobile menu sheet (disclosure, Escape returns focus), footer disclaimer; This week / Events / News / Season / 404 pages. Playwright + axe in CI: 360/768/1280, one shell per page, no horizontal scroll, 0 serious/critical, keyboard order and focus ring. Found and fixed: `vite preview` served the home HTML for `/events` (page hydrated twice); `scripts/pages-preview.ts` now mimics GitHub Pages (`/dir` → `/dir/`, unknown → `404.html`). `HomePage` renamed `WeekPage` (spec §11).
- [ ] **W2 — This week, top half**: header, intro, highlights, deadlines aside, 8-day timeline.
- [ ] **W3 — This week, bottom half**: featured events, other events, rotations, passes, priorities, coming soon, sources.
- [ ] **W4 — Week pages + history**: `/weeks/:id`, prev/next, notices, identityKey labels.
- [ ] **W5 — Events + News pages**: cross-week aggregation, URL filters, dated vs pending news.
- [ ] **W6 — Season theming**: `getActiveSeason`, no-flash head script, neutral fallback, Season page.
- [ ] **W7 — Prerender all routes**: every content route, `404.html`, base-path checks. `404.html` already exists from F2 (SPA fallback); check where `.data` files land once routes have loaders.

## Track S — Switches (each turns on one automation)

- [ ] **S1 — Go live (deploy only)**: repo public + Pages via Actions (user), `deploy.yml`.
- [ ] **S2 — Auto-merge**: `main` ruleset, `automerge` job, deploy dispatch.
- [ ] **S3 — Season PRs**: detect/propose season, contrast check, "Allow GitHub Actions to create and approve pull requests" (user).
- [ ] **S4 — Schedule on**: ChatGPT scheduled task, Sundays 10:00 Europe/Lisbon (user). Verify: custom MCP connector works from a *scheduled* task; schedule time zone. Note: C3 already showed a scheduled task can use the connector without approval pauses. Left: the recurring Sunday schedule for both tasks (research + fix) and one unattended cycle through S2's auto-merge.

## Open decisions

- `tests/fixtures/source/` (dev-investigation backup): keep, or remove once nothing needs it. Decide later.
- Before W2: how the site gets a week to render while `content/weeks/` is empty (e.g. load the fixture in dev only, or commit it under `content/weeks/` until the first real week). Track W says it "works on fixture/real files already in `content/weeks/`".

## Later

Archive list page · event detail pages · dark mode · display time-zone selector · artwork revisit.
