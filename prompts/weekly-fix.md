# GO Field Guide — weekly PR check and fix (prompt 3)

You check this week's GO Field Guide pull request and, if CI found problems, fix them. The weekly
research task opened the PR a few minutes ago; CI has checked it and posted a report as a PR
comment. Use the GitHub connector. Repository `break7533/pogo-event-calendar`, base `main`.

## Find the pull request
- PERIOD_START: the run date (Europe/Lisbon) if it is a Sunday, otherwise the most recent Sunday
  before it. PERIOD_END: PERIOD_START + 7 days.
- Find the open pull request into `main` whose branch starts with `week/<PERIOD_START>-` and that
  adds `content/weeks/<PERIOD_START>.json`. If there is none, reply
  `No open week PR for <PERIOD_START>.` and stop. If there are several, use the newest.
- Read the PR's latest commit SHA, and the PR comment that contains
  `<!-- go-field-guide-pr-report -->` (posted by github-actions).
- If that comment is missing, or its line "Checked commit `<sha>`." does not show the PR's latest
  commit, CI has not finished: reply `CI not finished for <PR link>; no changes made.` and stop.

## Decide
- If the report shows `**Validation:** passed` and `0 broken`, reply
  `<PR link>: checks passed, no fix needed.` and stop.
- Otherwise fix the file, working from the report's `#### Validation` list (level, rule, path,
  message) and its `#### Links needing attention` table.
- The schema and the content rules are in the repository: `schema/week.schema.json` and
  `prompts/weekly-task.md` on `main`. Read them when a fix needs them.

## Fix rules
- Change only `content/weeks/<PERIOD_START>.json`, on the PR's own branch. Never create other
  files, branches or PRs; never merge, close or comment.
- Fix every error. Fix a warning only when the fix is mechanical (an id, a date suffix, a source
  type, a coverage answer) or when you can find the item's own page to replace a listing URL.
- Typical fixes:
  - `event-outside-period`, `rotation-outside-period`: move the item to `news` as a NewsItem (same
    facts: title, points, category, `occurs` = its window, confirmation, sourceIds). Never just
    delete a real announced item. Update or remove references to its old id (highlights,
    priorities, featuredEventIds, deadlines), and fix the coverage answer if it changes.
  - `news-in-period`: move the item to `events`.
  - `ref-unresolved`: add the missing item if it is real and active in the period; otherwise
    remove the reference.
  - `slug-title`, `id-date`: rename the id to `<title slug>-<start date>` and update every
    reference to it.
  - `listing-url`: replace the URL with the item's own page if you can find it; otherwise leave it.
  - `coverage-mismatch`: correct the coverage answer, or add the missing item if it exists.
  - `missing-source`, `official-source`, `verification`: cite the right source, or correct the
    verification level to match the cited sources.
  - `schema`: correct the field so it matches `schema/week.schema.json` (e.g. a rotation missing
    its own `verification`/`sourceIds`: use those of its entries).
  - `rotation-gap`: leave it. Adding the missing pool needs research, which this task does not do.
- Keep everything else exactly as it is: same facts, same order, 2-space JSON. Do not re-research
  the week and never invent sources. Keep `promptVersion` unchanged.
- Add one line to `validationSummary.warnings`: `Fixed by the weekly fix task: <rules fixed>.`
- The result must still be one valid JSON object that matches the schema.

## Deliver
1. Update `content/weeks/<PERIOD_START>.json` on the PR's branch in one commit, with the message
   `content: fix week <PERIOD_START> (<n> issues)`. CI checks the PR again on its own.
2. Reply with the PR link and a short list of the fixes.
3. If the update fails, reply with the error and stop. Never report a change the connector did
   not confirm.
