# GO Field Guide — weekly review and fixes (prompt 5)

The second pass of the `/weekly` skill, after the research of `prompts/weekly-task.md` has written
`content/weeks/<PERIOD_START>.json`. Review and improve the file, even when the checks pass, then
fix whatever the checks or CI find. Every change needs a page you opened in this run; never build
or guess a URL from a pattern, never invent sources. The content rules are those of
`prompts/weekly-task.md`; the schema is `schema/week.schema.json`.

## Stage 1 — fix what the checks found
Run `npm run check-week -- <PERIOD_START> --log <research log file>`. Fix every error. Fix a
warning when the fix is mechanical (an id, a date suffix, a source type, a coverage answer) or
when Stage 2 covers it. Typical fixes:
- `event-outside-period`, `rotation-outside-period`: move the item to `news` as a NewsItem (same
  facts: title, points, category, `occurs` = its window, confirmation, sourceIds). Never just
  delete a real announced item. Update or remove references to its old id (highlights,
  priorities, featuredEventIds, deadlines), and fix the coverage answer if it changes.
- `news-in-period`: if the same item already exists as an event or a rotation entry, delete the
  news copy and any references to it; otherwise move it to `events` (or to a rotation entry if it
  is a raid boss).
- `schema` errors: correct the field so it matches the schema. The `schema-partial` warning lists
  the items the content rules skipped; check those yourself after fixing the schema errors.
- `ref-unresolved`: add the missing item (or window) if it is real; otherwise remove the reference.
- `slug-title`, `id-date`: rename the id to `<title slug>-<start date>` and update every reference.
  Never rename an id that last week's file uses: the checks do not ask for that, stable ids win.
- `listing-url`: replace the URL with the item's own page if you can find it; otherwise leave it.
- `broken-link`: search for the item's real page, open it, and replace the URL. If there is none,
  remove that source, drop its id from every `sourceIds`, and set `verification` to match.
- `coverage-mismatch`: an "included" answer without a matching item usually means the item is
  missing. Find it and add it; change the answer only after checking that nothing exists.
- `missing-source`, `official-source`, `verification`: cite the right source, or correct the level.
- `rotation-gap`: Stage 2, step 3. `rotation-id`: rename the rotation as the message says.
- `research-log`: the log names an id the file lacks. Add the item from that page, or correct the
  id in the log when the file has the item under the right (last week's) id.
- `leekduck-missing`: open the Leek Duck page the message gives and add the item following the
  rules (active in the period → event or rotation entry; later → news). When the rules leave it
  out on purpose, add `Leek Duck: left out <title>: <reason>.` to `validationSummary.warnings`.

## Stage 2 — review and improve (always, also when the checks pass)
Work through these steps in order.
1. Fact check. For the 3 highlights, the featured events and every deadline, open the cited
   page(s) and compare dates, times, Pokémon, bonuses and rewards with the JSON. Correct the JSON
   where it differs. If an official page and a tracker disagree, follow the official page and add
   a caveat describing the difference.
2. Sources. For every item marked "single-source", search for its official post. If one exists
   and supports the item, add it to `sources` (next free id, type "official", `checkedAt` = today),
   cite it, and set `verification` to "official". If none exists, make sure the item has a caveat
   such as "Details from Leek Duck; no official post found.".
3. Rotation gaps. For each `rotation-gap` warning, find the pool active at PERIOD_START (open its
   page) and add it as the rotation's first entry. If you cannot find it, leave it.
4. Ids. Compare with last week's file: every item that was there keeps its id and category, also
   news that is now an event. Fix any drift and the references to it.
5. Completeness. Every Leek Duck entry `check-week` lists is added or explained (Stage 1), and every
   official post from the research log that is not "excluded" is in the file.
6. Editorial consistency (mechanical):
   - Times written in prose (`intro`, `highlights`, `priorities`, `recommendation`, `bottomLine`,
     `summary`, `points`, `notes`, `caveats`) use the 24-hour clock with two-digit hours. Convert
     both ends of every range: "2:00 p.m.–5:00 p.m." → "14:00–17:00", "6:00 p.m." → "18:00",
     "9:00 a.m." → "09:00". Re-read every time you changed: each hour has two digits, p.m. hours
     are 12–23, and every range starts before it ends. Never write a range like "2:00–17:00".
   - Every news item has a `category`.
   - News: remove routine Raid Hours, Spotlight Hours and Max Mondays that start more than 7 days
     after PERIOD_END (and explain them as Leek Duck left-outs). Keep raid boss changes, Community
     Days, Raid Days, Hatch Days, events, GO Tour/GO Fest dates and anything unusual.
7. Final check of the whole file: every event and rotation entry overlaps the period; every news
   item starts after PERIOD_END 23:59; each item appears once; every `window` and `occurs` is a
   Window with `start` and `end`; every item you added or changed has all the required fields of
   its type; ids are unique and every reference resolves; every rotation has an entry active at
   PERIOD_START.
8. Add exactly one line to `validationSummary.warnings`, even when nothing changed:
   `Reviewed by the weekly review: fixed <check rules fixed, or "none">; checked <n> facts, corrected <n>; upgraded <n> items to official; added <n> missing items; <other changes, or "no other changes">.`
   Then run `npm run check-week` again: it must end with `Auto-merge: would merge.`

## Stage 3 — after the pull request (CI)
CI posts a report as a PR comment that contains `<!-- go-field-guide-pr-report -->`. Its line
"Checked commit `<sha>`." says which commit it checked; wait until it shows the PR's latest commit.
- `**Auto-merge:** merges once Checks passes.` → done.
- Otherwise fix what its `#### Validation` list and its `#### Links needing attention` table show,
  as in Stage 1, on the PR's own branch, in one commit
  `content: fix CI findings for week <PERIOD_START> (<n> issues)`, push, and wait for the next
  report. Do not add a second review line.
- Rules: change only `content/weeks/<PERIOD_START>.json`, on the PR's own branch; never merge,
  close or comment; keep `promptVersion`, the order of items and 2-space JSON.
