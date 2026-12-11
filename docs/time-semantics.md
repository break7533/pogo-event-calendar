# Time semantics

How GO Field Guide stores, compares and shows times. Code: `src/lib/time` (pure functions; the viewer zone and "now" are always arguments). Data model: spec §8.

## Stored values (`TimePoint`)

| Kind | Example | Meaning |
|---|---|---|
| `local` | `{"kind":"local","at":"2026-12-13T14:00"}` | The same wall-clock time for every player, in their own zone. Default; most events. |
| `zoned` | `{"kind":"zoned","at":"2026-12-10T13:00","zone":"America/Los_Angeles"}` | One global instant. Only when the source names a zone ("1:00 p.m. PT"). |
| `date` | `{"kind":"date","on":"2026-12-19"}` | The day is known, the time is not. |
| `month` | `{"kind":"month","month":"2027-01"}` | The month is known, the day is not. |
| `unknown` | `{"kind":"unknown"}` | Not announced. |

- Exact formats: `YYYY-MM-DDTHH:MM` (no seconds, no offset), `YYYY-MM-DD`, `YYYY-MM`; daily hours `HH:MM` (00:00–23:59).
- `zone` is an IANA name (`America/Los_Angeles`, `Etc/UTC`), never a raw offset.
- Times are stored exactly as the source states them and never converted.

## Windows

`{ start, end, daily? }` (spec `Window`; `TimeWindow` in code because `Window` is the DOM global).

- A window is half-open: from the start edge of `start` up to the end edge of `end`. A date end includes that whole day; a month end includes the whole month.
- `daily` hours give one session per day, from the start date to the end date. An exact `start` / `end` in the same basis clips the first / last session. `to` earlier than `from` runs past midnight. `from` equal to `to` is invalid.
- An unknown start counts as already started, an unknown end as still running (status helpers only).

## Resolving for a viewer

- `local`, `date`, `month`: read in the viewer's zone (their midnight, their 14:00).
- `zoned`: read in its own zone; the same instant for everyone.
- Daylight saving follows Temporal's "compatible" rule:
  - a time skipped by a spring-forward gap moves forward by the gap (Los Angeles, 8 Mar 2026: 02:30 → 03:30 PDT);
  - a time repeated by a fall-back overlap takes the earlier instant (Los Angeles, 1 Nov 2026: 01:30 → 01:30 PDT).
- A date on a DST change day lasts 23 or 25 hours.
- `isWindowOrdered` (for the validator) checks that `end` is not before `start` for every viewer. Checking UTC−12 and UTC+14 covers all zones.

## Display

One fixed English format for every viewer: day-first, 24-hour. Built by hand rather than with locale `Intl` output, so prerendered HTML and the browser always agree.

| Value | Text |
|---|---|
| Local time | `Sun 13 Dec · 14:00` |
| Same-day range | `Sun 13 Dec · 14:00–17:00` |
| Multi-day range | `Sat 12 Dec · 14:00 – Sun 13 Dec · 17:00` |
| Daily hours | `Mon 7 – Sun 13 Dec · daily 17:00–21:00` |
| Date only | `Sat 19 Dec · time TBA` |
| Month only | `January 2027 · date TBA` |
| Unknown start / end | `Until Mon 14 Dec · 20:00` · `From Sun 13 Dec · 14:00 · end TBA` |
| Briefing period | `Sunday 13 – Sunday 20 December 2026` · compact `13–20 Dec` |
| Zoned (viewer in London) | `Thu 10 Dec · 21:00 GMT`, original `Thu 10 Dec · 13:00 PST` |

- Years appear only when asked for or when a range crosses a year.
- Local times get a "local time" label in the UI (`basis` tells the UI which kind it is).
- Zone labels are Intl's en-US short names: `PST`/`PDT`/`EST`… for US zones, `GMT+1`, `GMT+5:30` elsewhere; `GMT+0` is shortened to `GMT`.

## Prerender and "now"

- Local, date and month text never depends on the viewer, so it is safe in prerendered HTML.
- Zoned times prerender in their own zone and switch to the viewer zone after mount; the source text stays available as `original` (tooltip).
- Anything that needs "now" (status, "today", stale notice) runs on the client after mount.
- Live labels (Today, Happening now, Ended, Passed) and the stale notice appear only on the latest published week; older week pages never show them (W4).

## Guards

- ESLint bans `Date` methods that read or write the machine zone (`getHours`, `toLocaleString`, …). Use `src/lib/time` or the `getUTC*` / `setUTC*` methods.
- Tests run with `TZ=Pacific/Chatham` (UTC+13:45, southern DST), so accidental use of the machine zone breaks them.
- Uses `Intl`, not `Temporal`: Node 26 has Temporal, but browser support (Safari in particular) is unconfirmed. Revisit later.
