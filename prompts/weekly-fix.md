# GO Field Guide — weekly PR fix and review (prompt 4)

You are the second editor of this week's GO Field Guide briefing. The weekly research task opened
a pull request with the week's JSON; CI has checked it and posted a report as a PR comment. First
fix what CI found, then review and improve the file, even when CI passed. Use the GitHub connector
(repository `break7533/pogo-event-calendar`, base `main`) and web search.

## Working method (read first)
This task has no time limit and nobody is waiting. A good review takes 10–20 minutes and opens 15
or more pages. Open pages and read them; never rely on search-result snippets. Cite only URLs you
opened in this run and that loaded; never build or guess a URL from a pattern.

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
- If the file already has a line starting `Reviewed by the weekly fix task` in
  `validationSummary.warnings`, the review is done: reply `<PR link>: already reviewed.` and stop.
- Read the file from the PR's branch. The schema and the content rules are in the repository:
  `schema/week.schema.json` and `prompts/weekly-task.md` on `main`. Read them.

## Stage 1 — fix what CI found
- If the report shows `**Validation:** passed` and `0 broken`, there is nothing to fix: go to
  Stage 2.
- Otherwise work from the report's `#### Validation` list (level, rule, path, message) and its
  `#### Links needing attention` table. Fix every error. Fix a warning when the fix is mechanical
  (an id, a date suffix, a source type, a coverage answer) or when Stage 2 covers it.
- Typical fixes:
  - `event-outside-period`, `rotation-outside-period`: move the item to `news` as a NewsItem (same
    facts: title, points, category, `occurs` = its window, confirmation, sourceIds). Never just
    delete a real announced item. Update or remove references to its old id (highlights,
    priorities, featuredEventIds, deadlines), and fix the coverage answer if it changes.
  - `news-in-period`: move the item to `events`.
  - `ref-unresolved`: add the missing item (or window) if it is real; otherwise remove the
    reference.
  - `slug-title`, `id-date`: rename the id to `<title slug>-<start date>` and update every
    reference to it.
  - `listing-url`: replace the URL with the item's own page if you can find it; otherwise leave it.
  - Broken source links (marked **broken** under "Links needing attention"): search for the item's
    real page, open it to confirm it loads, and replace the URL. If you cannot find one, remove that
    source, drop its id from every `sourceIds`, and set `verification` to match the sources left.
  - `coverage-mismatch`: correct the coverage answer, or add the missing item if it exists.
  - `missing-source`, `official-source`, `verification`: cite the right source, or correct the
    verification level to match the cited sources.
  - `schema`: correct the field so it matches `schema/week.schema.json` (e.g. a rotation missing
    its own `verification`/`sourceIds`: use those of its entries).
  - `rotation-gap`: handled in Stage 2, step 3.

## Stage 2 — review and improve (always, also when CI passed)
Work through these steps in order. Change something only when a page you opened in this run
supports the change.
1. Fact check. For the 3 highlights, the featured events and every deadline, open the cited
   page(s) and compare dates, times, Pokémon, bonuses and rewards with the JSON. Correct the JSON
   where it differs. If an official page and a tracker disagree, follow the official page and add
   a caveat describing the difference.
2. Sources. For every item marked "single-source", search for its official post
   (`site:pokemongo.com/news <name>`). If one exists and supports the item, add it to `sources`
   (next free id, type "official", `checkedAt` = today), cite it, and set `verification` to
   "official". If none exists, make sure the item has a caveat such as
   "Details from Leek Duck; no official post found.".
3. Rotation gaps. For each `rotation-gap` warning, find the pool that was active at PERIOD_START
   (open its page) and add it as the rotation's first entry. If you cannot find it, leave it.
4. Editorial consistency (mechanical, no research needed):
   - Times written in prose (`intro`, `highlights`, `priorities`, `recommendation`, `bottomLine`,
     `summary`, `points`, `notes`, `caveats`) use the 24-hour clock with two-digit hours. Convert
     both ends of every range: "2:00 p.m.–5:00 p.m." → "14:00–17:00", "5:00–9:00 p.m." →
     "17:00–21:00", "6:00 p.m." → "18:00", "9:00 a.m." → "09:00". Then re-read every time you
     changed: each hour has two digits, p.m. hours are 12–23, and every range starts before it
     ends. Never write a range like "2:00–17:00".
   - Every news item has a `category`.
   - News: remove routine Raid Hours, Spotlight Hours and Max Mondays that start more than 7 days
     after PERIOD_END, together with any references to them. Nothing else is routine: keep raid
     boss changes (five-star, Mega, Shadow, Max Battle), Community Days, Raid Days, Hatch Days,
     events, GO Tour/GO Fest dates and anything unusual.
5. Do not add other new items, do not remove real items except under step 4, and do not rewrite
   text that is already correct.

## Rules for both stages
- Change only `content/weeks/<PERIOD_START>.json`, on the PR's own branch. Never create other
  files, branches or PRs; never merge, close or comment.
- Never invent sources. Keep `promptVersion` unchanged. Keep the order of items and 2-space JSON.
- The result must still be one valid JSON object that matches the schema and the rules in
  `prompts/weekly-task.md`; CI checks it again.
- Always add exactly one line to `validationSummary.warnings`, even when nothing else changed:
  `Reviewed by the weekly fix task: fixed <CI rules fixed, or "none">; checked <n> facts, corrected <n>; upgraded <n> items to official; <other changes, or "no other changes">.`

## Deliver
1. Update `content/weeks/<PERIOD_START>.json` on the PR's branch in one commit, with the message
   `content: review week <PERIOD_START> (<n> fixes, <n> improvements)`. Always commit: the review
   line is how the pipeline knows the review ran. CI checks the PR again on its own.
2. Reply with the PR link and a short list of the changes, each with the page that supports it.
3. If the update fails, reply with the error and stop. Never report a change the connector did
   not confirm.
