# GO Field Guide

An unofficial, English-language Pokémon GO weekly briefing and event calendar for players worldwide.

> **Status:** bootstrap (phase F1). Docs only, no app code yet. Progress: [`docs/roadmap.md`](docs/roadmap.md).

## How it works (planned)

- **Content is JSON in this repo.** One file per week, `content/weeks/<sunday>.json`, covering Sunday to the following Sunday (8 days). Seasons live in `content/seasons/`. Indexes (latest week, previous/next) are derived at build time.
- **Static site.** Vite + React + TypeScript with React Router v7 (prerendered), deployed to GitHub Pages.
- **Weekly publishing.** A scheduled ChatGPT task researches the week, commits that one JSON file on a new branch and opens a pull request. GitHub Actions validates it (schema, cross-file rules, link check), posts a readable preview, merges eligible weekly PRs and deploys.
- **Seasons.** A newly detected season opens a separate `season-proposal` PR with a proposed palette. It is always reviewed by hand.
- **Times.** Event times are stored as the source states them: player-local by default, zoned only when the source names a zone.

## Docs

| File | Purpose |
|---|---|
| [`docs/spec.md`](docs/spec.md) | Full specification: architecture, data model, design, publishing, phases |
| [`docs/roadmap.md`](docs/roadmap.md) | Phase checklist |
| [`CLAUDE.md`](CLAUDE.md) | Working rules for Claude Code sessions |

## Development

Requires Node 26 (`nvm use`) and npm. App scaffold and npm scripts arrive in phase F2.

## Site

Planned URL: <https://break7533.github.io/pogo-event-calendar/> (not live yet).

## License

[MIT](LICENSE). It covers this repository's code and content and grants no rights to Pokémon names, trademarks or artwork.

## Disclaimer

GO Field Guide is an unofficial fan site, not affiliated with or endorsed by Niantic, Nintendo, The Pokémon Company or Game Freak. Pokémon and Pokémon GO are trademarks of their respective owners.
