# GO Field Guide

An unofficial, English-language Pokémon GO weekly briefing and event calendar for players worldwide.

> **Status:** site and publishing pipeline built; going live with S1 (deploy). Progress: [`docs/roadmap.md`](docs/roadmap.md).

## How it works

- **Content is JSON in this repo.** One file per week, `content/weeks/<sunday>.json`, covering Sunday to the following Sunday (8 days). Seasons live in `content/seasons/`. Indexes (latest week, previous/next) are derived at build time.
- **Static site.** Vite + React + TypeScript with React Router v8 (prerendered), deployed to GitHub Pages.
- **Weekly publishing.** On Sundays the `/weekly` Claude Code skill researches the week, checks and reviews the JSON locally, commits that one file on a new branch and opens a pull request. GitHub Actions validates it (schema, cross-file rules, link check, Leek Duck completeness check), posts a readable preview, merges eligible weekly PRs and deploys.
- **Seasons.** A newly detected season opens a separate `season-proposal` PR with a proposed palette. It is always reviewed by hand.
- **Times.** Event times are stored as the source states them: player-local by default, zoned only when the source names a zone.

## Docs

| File | Purpose |
|---|---|
| [`docs/spec.md`](docs/spec.md) | Full specification: architecture, data model, design, publishing, phases |
| [`docs/roadmap.md`](docs/roadmap.md) | Phase checklist |
| [`docs/content-model.md`](docs/content-model.md) | Content files, schema vs validator |
| [`docs/time-semantics.md`](docs/time-semantics.md) | How times are stored, resolved and shown |
| [`docs/publishing.md`](docs/publishing.md) | Weekly PR flow: CI, guard, link check, preview comment |
| [`CLAUDE.md`](CLAUDE.md) | Working rules for Claude Code sessions |

## Development

Requires Node 26 (`nvm use`) and npm.

```sh
npm install
npm run dev         # dev server: http://localhost:5173/pogo-event-calendar/
npm run build       # prerendered static site in build/client/
npm run preview     # serve the build: http://localhost:4173/pogo-event-calendar/
npm test            # unit tests (Vitest)
npm run test:e2e    # browser tests at 360/768/1280 with axe (after npm run build; first time: npx playwright install chromium)
npm run lint        # ESLint
npm run typecheck   # React Router typegen + tsc
npm run schema      # regenerate schema/week.schema.json from the Zod schema
npm run validate    # check content/ (weeks + seasons) against the schema and cross-file rules
npm run check-week -- <id>   # CI's checks for one week file, plus the auto-merge decision
```

## Site

Planned URL: <https://break7533.github.io/pogo-event-calendar/> (not live yet).

## License

[MIT](LICENSE). It covers this repository's code and content and grants no rights to Pokémon names, trademarks or artwork.

## Disclaimer

GO Field Guide is an unofficial fan site, not affiliated with or endorsed by Niantic, Nintendo, The Pokémon Company or Game Freak. Pokémon and Pokémon GO are trademarks of their respective owners.
