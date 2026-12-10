# CLAUDE.md

GO Field Guide: unofficial Pokémon GO weekly briefing + event calendar. Static React/TS site on GitHub Pages; content is JSON in this repo. Full spec: `docs/spec.md`.

## Start of every session

1. Read this file.
2. Read `docs/roadmap.md` and find the next unchecked phase.
3. Read that phase in `docs/spec.md` §12, plus the sections it relies on.
4. Work on that one phase only.

## Phase rules (stop-safe)

- One phase = one small PR (F1 = the first commit), merged to `main` with checks green.
- Every phase ends in a working state: nothing half-wired, no failing checks, no partly enabled automation.
- Switches are flipped last, each in its own phase: deploy (S1), auto-merge (S2), season PRs (S3), schedule (S4). Until then nothing runs unattended.
- Tick the phase in `docs/roadmap.md` with a one-line note, in the same PR.
- Order: F → (C and W, either order or interleaved) → S. Within a track, go in order.

## Always ask first

- Before every push, merge or PR creation.
- Before any GitHub setting change (visibility, Pages, rulesets, Actions permissions) or ChatGPT task/connector change. The user makes these changes.
- Before touching a published file in `content/weeks/` (only `corrections[]`, via manual PR) or anything in `content/seasons/`.

## Conventions

- US English everywhere (code, docs, content).
- Node 26 (`.nvmrc`), npm. Stack from F2: Vite, React, TypeScript, React Router v7 framework mode (`ssr: false` + `prerender`), Zod, lucide-react, CSS Modules, Vitest + Testing Library, ESLint.
- Base path: `/pogo-event-calendar/`.
- Commit messages: Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `ci:`, `content:`).
- No official artwork stored in the repo (v1). Link to official pages instead.

## Content invariants (spec §4, §8)

- Weeks: `content/weeks/<id>.json`; `id` = `startsOn` = a Sunday; `endsOn` = `startsOn` + 7.
- Published weeks are immutable except `corrections[]`. History is never moved or deleted.
- Indexes (latest, prev/next, season table) are derived at build. Never add hand-kept index files.
- Times: `TimePoint` `local` by default; `zoned` only when the source names a zone. Never convert source times.
- `tests/fixtures/source/` is a backup of the dev investigation, kept as received: the preview Markdown and probe runs v1–v3 (v1 is RTF). No code or tests read it. F5 derives the real fixtures from it into `tests/fixtures/weeks/` and `tests/fixtures/probe/`. It may be removed later (open decision in `docs/roadmap.md`).

## Environment notes

- `gh` / `gh api` fails inside the Claude Code sandbox (TLS error OSStatus -26276). Run it unsandboxed.
- `origin` uses SSH: `git@github.com:break7533/pogo-event-calendar.git`.
