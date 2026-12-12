# Fixture coverage

Line-by-line map from the preview briefing to the dev fixture:

- Preview: `tests/fixtures/weeks/2026-12-07.preview.md` (identical copy of `tests/fixtures/source/pokemon_go_weekly_briefing_2026-12-07_to_13.md`).
- Fixture: `tests/fixtures/weeks/2026-12-07.json` (`contentStatus: "fixture"`).
- Enforced by `tests/fixture-coverage.test.ts`: every non-blank preview line has exactly one row, each excerpt matches its line, and every path resolves in the fixture. **Unmapped lines: 0.**
- Rendered (W3): `src/components/week/WeekSections.test.tsx` renders the fixture's week page, plus its News page entries for the `news[…]` rows (W8: This week has no Coming soon section), and checks that the text behind every data and derived row is on them (`tests/support/coverage.ts` maps windows, points and flags to their displayed text). Editor notes (`validationSummary`) are never shown, so those paths are skipped.

**Kinds** (179 lines: 131 data, 22 derived, 26 layout)

- **data**: the line's content is stored at the listed paths.
- **derived**: the line is a view computed from the listed paths (the daily schedule and quick calendar tables); it is not stored.
- **layout**: headings, table headers and separators. Paths, when given, name the section the heading introduces.

**Paths**: dot-separated; `[n]` is an array index, `[some-id]` selects the array item with that `id`. Example: `events[december-community-day-2026-12-12].windows[weekend]`.

**Conversion choices**

- All times are `local` (the preview states Portugal times without saying which are fixed-zone); `timeContext.semanticsVerified: false`.
- The preview cites no URLs: `sources` is empty and every item is `verification: "unverified"` (fixtures are exempt from the source rules).
- Text is kept, with US spelling ("color"). Editorial lines are stored as written.
- Season: the preview does not name one, so `season.status` is `"missing"`.

| Line | Preview text | Kind | Stored at | Note |
|---|---|---|---|---|
| 1 | `# 🔴 Pokémon GO Weekly Briefing` | data | `title` | Generic heading; the fixture uses a specific title (spec A2: at most 6 words, never generic). |
| 2 | `**7–13 December 2026 · Portugal 🇵🇹 (Europe/Lis` | data | `id`<br>`startsOn`<br>`endsOn`<br>`timeContext.sourceZone` | Mon 7 – Sun 13 Dec. Fixtures are exempt from the Sunday-to-Sunday rule. |
| 4 | `> This is a particularly good week for collector` | data | `intro` |  |
| 6 | `## At a glance` | layout | `highlights` |  |
| 8 | `- **🥇 December Community Day:** Saturday and Su` | data | `highlights[0]` |  |
| 9 | `- **🥈 Minior debut:** Friday, 11 December, from` | data | `highlights[1]` |  |
| 10 | `- **🥉 Legendary raid rotation:** New Legendary ` | data | `highlights[2]` | refId points at the five-star rotation. |
| 12 | `## Daily schedule` | derived | `events` | Day-by-day view built from event windows (W2), not stored. |
| 14 | `All times are Portugal local time.` | data | `timeContext.sourceZone`<br>`timeContext.semanticsVerified` | All times stored as local; semantics not verified. |
| 16 | `\| Date \| Event \| Time \|` | layout |  |  |
| 17 | `\|---\|---\|---\|` | layout |  |  |
| 18 | `\| Mon 7 Dec \| Max Monday — Dynamax Deino \| 06:00` | derived | `events[max-monday-dynamax-deino-2026-12-07].window` |  |
| 19 | `\| Mon 7 Dec \| Tropical Paradise ends \| 20:00 \|` | derived | `events[tropical-paradise].window.end`<br>`deadlines[deadline-tropical-paradise-ends]` |  |
| 20 | `\| Tue 8 Dec \| Pokémon Champions Celebration star` | derived | `events[pokemon-champions-celebration-2026-12-08].window.start` |  |
| 21 | `\| Wed 9 Dec \| New Legendary and Mega raid rotati` | derived | `rotations[five-star-raids-2026-12-07].entries[1].window.start`<br>`rotations[mega-raids-2026-12-07].entries[1].window.start` |  |
| 22 | `\| Wed 9 Dec \| Raid Hour \| 18:00–19:00 \|` | derived | `events[raid-hour-2026-12-09].window` |  |
| 23 | `\| Thu 10 Dec \| Starly Spotlight Hour \| 18:00–19:` | derived | `events[starly-spotlight-hour-2026-12-10].window` |  |
| 24 | `\| Fri 11 Dec \| Minior Showers: Geminids begins \|` | derived | `events[minior-showers-geminids-2026-12-11].window.start` |  |
| 25 | `\| Sat 12 Dec \| December Community Day — Part 1 \|` | derived | `events[december-community-day-2026-12-12].windows[saturday]` |  |
| 26 | `\| Sun 13 Dec \| December Community Day — Part 2 \|` | derived | `events[december-community-day-2026-12-12].windows[sunday]` |  |
| 28 | `## Raids and Max Battles` | layout | `rotations` |  |
| 30 | `### Five-star raids` | data | `rotations[five-star-raids-2026-12-07].title` |  |
| 32 | `\| Pokémon \| Availability \|` | layout |  |  |
| 33 | `\|---\|---\|` | layout |  |  |
| 34 | `\| Regidrago \| Until Tue 8 Dec, 22:00 \|` | data | `rotations[five-star-raids-2026-12-07].entries[0]`<br>`deadlines[deadline-regidrago-mega-slowbro]` |  |
| 35 | `\| Latias, Latios, Heatran, Cobalion, Terrakion, ` | data | `rotations[five-star-raids-2026-12-07].entries[1]` | End date only (Tue 15 Dec), no time. |
| 37 | `The eight Legendary Pokémon have scheduled appea` | data | `rotations[five-star-raids-2026-12-07].entries[1].simultaneous`<br>`rotations[five-star-raids-2026-12-07].entries[1].note` |  |
| 39 | `During the Champions Celebration, event Legendar` | data | `events[pokemon-champions-celebration-2026-12-08].encounters[4].pokemon[0].specialBackground`<br>`deadlines[deadline-champions-special-background]` |  |
| 41 | `### Mega raids` | data | `rotations[mega-raids-2026-12-07].title` |  |
| 43 | `- **Mega Slowbro:** until Tuesday 8 December, 22` | data | `rotations[mega-raids-2026-12-07].entries[0]`<br>`deadlines[deadline-regidrago-mega-slowbro]` |  |
| 44 | `- **Mega Gengar:** Wednesday 9 December, 06:00 –` | data | `rotations[mega-raids-2026-12-07].entries[1]` |  |
| 46 | `### Shadow raids` | data | `rotations[shadow-raids-2026-12-07].title` |  |
| 48 | `**Shadow Dialga** continues in five-star Shadow ` | data | `rotations[shadow-raids-2026-12-07].entries[0]`<br>`rotations[shadow-raids-2026-12-07].entries[0].pokemon[0].shiny`<br>`deadlines[deadline-shadow-dialga]` | Date-only end. |
| 50 | `### Raid Hour — Wednesday 9 December` | data | `events[raid-hour-2026-12-09].title`<br>`events[raid-hour-2026-12-09].window.start` |  |
| 52 | `**18:00–19:00.** The five-star raid rotation is ` | data | `events[raid-hour-2026-12-09].window`<br>`events[raid-hour-2026-12-09].caveats[0]`<br>`events[raid-hour-2026-12-09].unknowns[0]` |  |
| 54 | `### Max Battles` | data | `rotations[max-battles-2026-12-07].title` |  |
| 56 | `**Dynamax Deino — Monday 7 December, 06:00–21:00` | data | `events[max-monday-dynamax-deino-2026-12-07].window`<br>`rotations[max-battles-2026-12-07].entries[0]` |  |
| 58 | `No separate Max Battle Day is scheduled for this` | data | `rotations[max-battles-2026-12-07].entries[0].note` |  |
| 60 | `## Spotlight Hour` | layout | `events[starly-spotlight-hour-2026-12-10]` |  |
| 62 | `### Starly — Thursday 10 December` | data | `events[starly-spotlight-hour-2026-12-10].title`<br>`events[starly-spotlight-hour-2026-12-10].window.start` |  |
| 64 | `- **18:00–19:00**` | data | `events[starly-spotlight-hour-2026-12-10].window` |  |
| 65 | `- **2× Catch Stardust**` | data | `events[starly-spotlight-hour-2026-12-10].bonuses[0]` |  |
| 66 | `- Starly can be Shiny, but no additional Spotlig` | data | `events[starly-spotlight-hour-2026-12-10].encounters[0].pokemon[0].shiny` | Available; odds not announced. |
| 68 | `## Pokémon Champions Celebration` | data | `events[pokemon-champions-celebration-2026-12-08].title` |  |
| 70 | `**8–14 December · 10:00 Tuesday – 20:00 Monday**` | data | `events[pokemon-champions-celebration-2026-12-08].window` |  |
| 72 | `Highlights:` | layout | `events[pokemon-champions-celebration-2026-12-08].encounters` |  |
| 74 | `- Increased chance of finding **Kecleon at PokéS` | data | `events[pokemon-champions-celebration-2026-12-08].encounters[0]`<br>`events[pokemon-champions-celebration-2026-12-08].bonuses[0]` |  |
| 75 | `- Wild encounters include Charmander, Starly and` | data | `events[pokemon-champions-celebration-2026-12-08].encounters[1]` | "Possible" Absol and Gible carry a note. |
| 76 | `- One-star raids: Bagon, Litten and Frigibax.` | data | `events[pokemon-champions-celebration-2026-12-08].encounters[2]` |  |
| 77 | `- Three-star raids: Raichu, Garchomp and Rillabo` | data | `events[pokemon-champions-celebration-2026-12-08].encounters[3]` |  |
| 78 | `- Five-star raids: the eight Legendary Pokémon l` | data | `events[pokemon-champions-celebration-2026-12-08].encounters[4]` |  |
| 79 | `- Event raid encounters can have Special Backgro` | data | `events[pokemon-champions-celebration-2026-12-08].notes[0]`<br>`events[pokemon-champions-celebration-2026-12-08].encounters[4].pokemon[0].specialBackground` |  |
| 81 | `### Shiny opportunities` | layout | `events[pokemon-champions-celebration-2026-12-08].encounters` |  |
| 83 | `Charmander, Starly, Grookey, Absol, Gible, Bagon` | data | `events[pokemon-champions-celebration-2026-12-08].encounters[1].pokemon[0].shiny`<br>`events[pokemon-champions-celebration-2026-12-08].encounters[2].pokemon[0].shiny`<br>`events[pokemon-champions-celebration-2026-12-08].encounters[3].pokemon[0].shiny`<br>`events[pokemon-champions-celebration-2026-12-08].encounters[4].pokemon[0].shiny` | Every listed Pokémon: available, odds not announced. Kecleon is not listed, so no shiny field. |
| 85 | `### Free event GO Pass` | data | `events[pokemon-champions-celebration-2026-12-08].pass` |  |
| 87 | `Automatically received on Tuesday 8 December.` | data | `events[pokemon-champions-celebration-2026-12-08].pass.notes[0]` |  |
| 89 | `Free rewards include:` | layout | `events[pokemon-champions-celebration-2026-12-08].pass.freeRewards` |  |
| 91 | `- Event Pokémon encounters` | data | `events[pokemon-champions-celebration-2026-12-08].pass.freeRewards[0]` |  |
| 92 | `- Golden Razz Berries` | data | `events[pokemon-champions-celebration-2026-12-08].pass.freeRewards[1]` |  |
| 93 | `- Silver Pinap Berries` | data | `events[pokemon-champions-celebration-2026-12-08].pass.freeRewards[2]` |  |
| 94 | `- Premium Battle Pass` | data | `events[pokemon-champions-celebration-2026-12-08].pass.freeRewards[3]` |  |
| 96 | `Free-pass milestones:` | layout | `events[pokemon-champions-celebration-2026-12-08].pass.milestones` |  |
| 98 | `- Rank 1: 7× GO Transporter Energy per hour.` | data | `events[pokemon-champions-celebration-2026-12-08].pass.milestones[0]` |  |
| 99 | `- Rank 10: 2× Candy for catching Pokémon.` | data | `events[pokemon-champions-celebration-2026-12-08].pass.milestones[1]` |  |
| 100 | `- Rank 20: 3,000 additional XP per completed Rai` | data | `events[pokemon-champions-celebration-2026-12-08].pass.milestones[2]` |  |
| 102 | `The extra two free Raid Passes per day at Rank 2` | data | `events[pokemon-champions-celebration-2026-12-08].pass.milestones[3]` | Deluxe tier. |
| 104 | `Claim unlocked rewards by **Wednesday 16 Decembe` | data | `events[pokemon-champions-celebration-2026-12-08].pass.claimBy`<br>`deadlines[deadline-champions-pass-claim]` |  |
| 106 | `## Minior Showers: Geminids` | data | `events[minior-showers-geminids-2026-12-11].title` |  |
| 108 | `**Friday 11 December, 17:00 – Wednesday 16 Decem` | data | `events[minior-showers-geminids-2026-12-11].window`<br>`deadlines[deadline-minior-showers-ends]` |  |
| 110 | `- Minior debuts, with one new core colour for th` | data | `events[minior-showers-geminids-2026-12-11].encounters[0].pokemon[0]`<br>`events[minior-showers-geminids-2026-12-11].encounters[0].pokemon[1]` | One PokemonRef per hemisphere; colors not named. |
| 111 | `- Increased Stardust for catching Minior.` | data | `events[minior-showers-geminids-2026-12-11].bonuses[0]` |  |
| 112 | `- Increased chance of finding Minior in the wild` | data | `events[minior-showers-geminids-2026-12-11].bonuses[1]`<br>`events[minior-showers-geminids-2026-12-11].windows[evening-hours]` | One daily window, 17:00–21:00. |
| 113 | `- Shooting stars appear in the in-game sky durin` | data | `events[minior-showers-geminids-2026-12-11].notes[0]` |  |
| 115 | `This is a good opportunity to collect Stardust a` | data | `events[minior-showers-geminids-2026-12-11].description`<br>`events[minior-showers-geminids-2026-12-11].caveats[0]`<br>`events[minior-showers-geminids-2026-12-11].encounters[0].pokemon[0].shiny` |  |
| 117 | `## December Community Day` | data | `events[december-community-day-2026-12-12].title` |  |
| 119 | `**Saturday 12 and Sunday 13 December, 14:00–17:0` | data | `events[december-community-day-2026-12-12].windows[featured-hours]` |  |
| 121 | `Featured Pokémon:` | layout | `events[december-community-day-2026-12-12].encounters` |  |
| 123 | `\| Saturday 12 December \| Sunday 13 December \|` | data | `events[december-community-day-2026-12-12].encounters[0].label`<br>`events[december-community-day-2026-12-12].encounters[1].label` |  |
| 124 | `\|---\|---\|` | layout |  |  |
| 125 | `\| Vulpix \| Zorua \|` | data | `events[december-community-day-2026-12-12].encounters[0].pokemon[0]`<br>`events[december-community-day-2026-12-12].encounters[1].pokemon[0]` |  |
| 126 | `\| Alolan Vulpix \| Pawniard \|` | data | `events[december-community-day-2026-12-12].encounters[0].pokemon[1]`<br>`events[december-community-day-2026-12-12].encounters[1].pokemon[1]` | Alolan Vulpix: species vulpix, form alola. |
| 127 | `\| Grookey \| Sobble \|` | data | `events[december-community-day-2026-12-12].encounters[0].pokemon[2]`<br>`events[december-community-day-2026-12-12].encounters[1].pokemon[2]` |  |
| 128 | `\| Scorbunny \| Nickit \|` | data | `events[december-community-day-2026-12-12].encounters[0].pokemon[3]`<br>`events[december-community-day-2026-12-12].encounters[1].pokemon[3]` |  |
| 129 | `\| Lechonk \| Frigibax \|` | data | `events[december-community-day-2026-12-12].encounters[0].pokemon[4]`<br>`events[december-community-day-2026-12-12].encounters[1].pokemon[4]` |  |
| 130 | `\| Tinkatink \| Gible (rarer) \|` | data | `events[december-community-day-2026-12-12].encounters[0].pokemon[5]`<br>`events[december-community-day-2026-12-12].encounters[1].pokemon[5]` | Gible rarer. |
| 131 | `\| Piplup (rarer) \| Deino (rarer) \|` | data | `events[december-community-day-2026-12-12].encounters[0].pokemon[6]`<br>`events[december-community-day-2026-12-12].encounters[1].pokemon[6]` | Piplup and Deino rarer. |
| 133 | `All featured Pokémon may appear between **09:00 ` | data | `events[december-community-day-2026-12-12].windows[extended-hours]`<br>`events[december-community-day-2026-12-12].notes[0]` |  |
| 135 | `The featured Pokémon have the same Shiny encount` | data | `events[december-community-day-2026-12-12].encounters[0].pokemon[0].shiny`<br>`events[december-community-day-2026-12-12].caveats[0]`<br>`events[december-community-day-2026-12-12].notes[1]` | Odds boosted, with the source wording as caveat. |
| 137 | `### Evolution deadline and exclusive moves` | layout | `events[december-community-day-2026-12-12].moves` |  |
| 139 | `From Saturday 09:00 until Sunday 21:00, evolve e` | data | `events[december-community-day-2026-12-12].windows[weekend]`<br>`deadlines[deadline-community-day-moves]` |  |
| 141 | `Notable evolutions:` | layout | `events[december-community-day-2026-12-12].moves` |  |
| 143 | `- Zweilous → Hydreigon: **Brutal Swing**` | data | `events[december-community-day-2026-12-12].moves[0]` |  |
| 144 | `- Gabite → Garchomp: **Earth Power**` | data | `events[december-community-day-2026-12-12].moves[1]` |  |
| 145 | `- Bisharp → Kingambit: **Kowtow Cleave**` | data | `events[december-community-day-2026-12-12].moves[2]` |  |
| 146 | `- Arctibax → Baxcalibur: **Glaive Rush**` | data | `events[december-community-day-2026-12-12].moves[3]` |  |
| 147 | `- Drizzile → Inteleon: **Hydro Cannon**` | data | `events[december-community-day-2026-12-12].moves[4]` |  |
| 148 | `- Thwackey → Rillaboom: **Frenzy Plant**` | data | `events[december-community-day-2026-12-12].moves[5]` |  |
| 149 | `- Tinkatuff → Tinkaton: **Gigaton Hammer**` | data | `events[december-community-day-2026-12-12].moves[6]` |  |
| 151 | `**Kingambit shortcut:** defeat just one Dark- or` | data | `events[december-community-day-2026-12-12].requirements[0]` |  |
| 153 | `### Bonuses` | layout | `events[december-community-day-2026-12-12].bonuses` |  |
| 155 | `Most bonuses run during 14:00–17:00 each day:` | data | `events[december-community-day-2026-12-12].bonuses[0].windowId`<br>`events[december-community-day-2026-12-12].windows[featured-hours]` |  |
| 157 | `- 2× XP from catching` | data | `events[december-community-day-2026-12-12].bonuses[0]` |  |
| 158 | `- 2× Stardust from catching` | data | `events[december-community-day-2026-12-12].bonuses[1]` |  |
| 159 | `- 2× Candy from catching` | data | `events[december-community-day-2026-12-12].bonuses[2]` |  |
| 160 | `- 2× chance of Candy XL for Trainers level 31+` | data | `events[december-community-day-2026-12-12].bonuses[3]` | Condition: Trainers level 31+. |
| 161 | `- Half Egg Hatch Distance` | data | `events[december-community-day-2026-12-12].bonuses[4]` |  |
| 163 | `Some additional bonuses last from Saturday 09:00` | data | `events[december-community-day-2026-12-12].bonuses[5].windowId`<br>`events[december-community-day-2026-12-12].windows[weekend]` |  |
| 165 | `- Incense lasts 3 hours (excluding Daily Adventu` | data | `events[december-community-day-2026-12-12].bonuses[5]` | Caveat: excludes Daily Adventure Incense. |
| 166 | `- Lures last 1 hour.` | data | `events[december-community-day-2026-12-12].bonuses[6]` |  |
| 167 | `- Up to two Special Trades per day.` | data | `events[december-community-day-2026-12-12].bonuses[7]` |  |
| 168 | `- 50% less Stardust for trades.` | data | `events[december-community-day-2026-12-12].bonuses[8]` |  |
| 170 | `The paid Special Research is optional; the main ` | data | `events[december-community-day-2026-12-12].paid[0]` |  |
| 172 | `## Other free rewards and deadlines` | layout | `deadlines` |  |
| 174 | `### GO Pass: December` | data | `events[go-pass-december].title` |  |
| 176 | `Already active; runs until **5 January 2027, 10:` | data | `events[go-pass-december].window`<br>`events[go-pass-december].pass.notes[0]`<br>`deadlines[deadline-go-pass-december-ends]` | Start unknown ("already active"). |
| 178 | `Free rewards include:` | layout | `events[go-pass-december].pass.freeRewards` |  |
| 180 | `- Kyurem encounter (Shiny possible)` | data | `events[go-pass-december].pass.freeRewards[0]` |  |
| 181 | `- Rare Candy XL` | data | `events[go-pass-december].pass.freeRewards[1]` |  |
| 182 | `- Premium Battle Pass` | data | `events[go-pass-december].pass.freeRewards[2]` |  |
| 183 | `- Lucky Egg` | data | `events[go-pass-december].pass.freeRewards[3]` |  |
| 185 | `Free milestones:` | layout | `events[go-pass-december].pass.milestones` |  |
| 187 | `- Rank 1: increased Friendship XP and 2× Friends` | data | `events[go-pass-december].pass.milestones[0]` |  |
| 188 | `- Rank 25: increased Gift limits.` | data | `events[go-pass-december].pass.milestones[1]` |  |
| 189 | `- Rank 50: 2× Daily Adventure Incense duration.` | data | `events[go-pass-december].pass.milestones[2]` |  |
| 190 | `- Rank 75: increased Egg XP and Stardust.` | data | `events[go-pass-december].pass.milestones[3]` |  |
| 192 | `The GO Pass Deluxe adds paid rewards. Rewards ex` | data | `events[go-pass-december].paid[0]`<br>`events[go-pass-december].pass.expiresAt`<br>`deadlines[deadline-go-pass-december-expires]` |  |
| 194 | `### GO Battle League` | data | `rotations[go-battle-league-2026-12-07].title` |  |
| 196 | `- Until Tuesday 8 December: Great, Ultra and Mas` | data | `rotations[go-battle-league-2026-12-07].entries[0]` |  |
| 197 | `- From Tuesday: Great League Mega Edition and Mo` | data | `rotations[go-battle-league-2026-12-07].entries[1]`<br>`rotations[go-battle-league-2026-12-07].unknowns[0]` | Change time not stated. |
| 198 | `- Thursday 10 December: GO Battle Thursday, up t` | data | `events[go-battle-thursday-2026-12-10]` | Special days inside a rotation are events. |
| 200 | `## What is worth doing?` | layout | `priorities` |  |
| 202 | `1. **Community Day, both days:** best Shiny oppo` | data | `priorities[0]` |  |
| 203 | `2. **Minior, Friday evening onwards:** new Pokém` | data | `priorities[1]` | US spelling: color. |
| 204 | `3. **Champions Celebration:** Legendary raids, S` | data | `priorities[2]` |  |
| 205 | `4. **Shadow Dialga:** Shiny Shadow opportunity a` | data | `priorities[3]` |  |
| 206 | `5. **Starly Spotlight Hour:** 2× Stardust.` | data | `priorities[4]` |  |
| 207 | `6. **Dynamax Deino:** useful if you need a Dynam` | data | `priorities[5]` |  |
| 209 | `**Practical recommendation:** save Stardust farm` | data | `recommendation` |  |
| 211 | `---` | layout |  |  |
| 213 | `# 📰 News & Coming Soon` | layout | `news` |  |
| 215 | `These are presented as confirmed announcements i` | data | `news[clone-special-raid-day-2026-12-19].confirmation`<br>`news[community-day-classic-2027-01-02].confirmation` | Every news item is confirmed; rumors are never stored. |
| 217 | `## 19 December — Clone Special Raid Day` | data | `news[clone-special-raid-day-2026-12-19].title`<br>`news[clone-special-raid-day-2026-12-19].occurs` |  |
| 219 | `- Clone Pikachu, Clone Venusaur, Clone Charizard` | data | `news[clone-special-raid-day-2026-12-19].points[0]`<br>`news[clone-special-raid-day-2026-12-19].pokemon[0]` |  |
| 220 | `- Armored Mewtwo appears in five-star raids from` | data | `news[clone-special-raid-day-2026-12-19].points[1]`<br>`news[clone-special-raid-day-2026-12-19].parts[0]`<br>`news[clone-special-raid-day-2026-12-19].pokemon[4]` |  |
| 221 | `- Up to six free Raid Passes.` | data | `news[clone-special-raid-day-2026-12-19].points[2]` |  |
| 222 | `- Shiny Armored Mewtwo and Shiny Clone Pokémon a` | data | `news[clone-special-raid-day-2026-12-19].points[3]`<br>`news[clone-special-raid-day-2026-12-19].pokemon[0].shiny`<br>`news[clone-special-raid-day-2026-12-19].pokemon[4].shiny` |  |
| 224 | `## 22–28 December — Winter Holiday` | data | `news[winter-holiday-2026-12-22].title`<br>`news[winter-holiday-2026-12-22].occurs` |  |
| 226 | `- New costumed Pokémon.` | data | `news[winter-holiday-2026-12-22].points[0]` |  |
| 227 | `- First Shiny Rolycoly opportunity.` | data | `news[winter-holiday-2026-12-22].points[1]`<br>`news[winter-holiday-2026-12-22].pokemon[0]` |  |
| 228 | `- Super Max Mega Glalie.` | data | `news[winter-holiday-2026-12-22].points[2]`<br>`news[winter-holiday-2026-12-22].pokemon[1]` |  |
| 230 | `## 26 December — Chingling Hatch Day` | data | `news[chingling-hatch-day-2026-12-26].title`<br>`news[chingling-hatch-day-2026-12-26].occurs.start` |  |
| 232 | `**11:00–17:00.**` | data | `news[chingling-hatch-day-2026-12-26].occurs` |  |
| 234 | `- Increased Shiny Chingling hatch chance.` | data | `news[chingling-hatch-day-2026-12-26].points[0]`<br>`news[chingling-hatch-day-2026-12-26].pokemon[0].shiny` |  |
| 235 | `- Half Hatch Distance.` | data | `news[chingling-hatch-day-2026-12-26].points[1]` |  |
| 236 | `- Free Timed Research with an Incubator and XP.` | data | `news[chingling-hatch-day-2026-12-26].points[2]` |  |
| 238 | `## January 2027 — Upcoming special weekends` | layout | `news[community-day-classic-2027-01-02]`<br>`news[super-mega-raid-day-2027-01-09]`<br>`news[community-day-2027-01-16]` |  |
| 240 | `- **2 January:** Community Day Classic.` | data | `news[community-day-classic-2027-01-02]` |  |
| 241 | `- **9 January:** Super Mega Raid Day.` | data | `news[super-mega-raid-day-2027-01-09]` |  |
| 242 | `- **16 January:** Community Day.` | data | `news[community-day-2027-01-16]` |  |
| 244 | `## Pokémon GO Tour: Alola — February 2027` | data | `news[pokemon-go-tour-alola-2027-02-19].title`<br>`news[pokemon-go-tour-alola-2027-02-19].occurs` |  |
| 246 | `- In-person events: **19–21 February**.` | data | `news[pokemon-go-tour-alola-2027-02-19].parts[0]` |  |
| 247 | `- Global event: **27–28 February**.` | data | `news[pokemon-go-tour-alola-2027-02-19].parts[1]` |  |
| 249 | `---` | layout |  |  |
| 251 | `## Quick calendar to save` | derived | `events`<br>`news` | Calendar view built from events, deadlines and news, not stored. |
| 253 | `\| Date \| Event \|` | layout |  |  |
| 254 | `\|---\|---\|` | layout |  |  |
| 255 | `\| 7 Dec \| Dynamax Deino Max Monday; Tropical Par` | derived | `events[max-monday-dynamax-deino-2026-12-07].window`<br>`deadlines[deadline-tropical-paradise-ends]` |  |
| 256 | `\| 8 Dec \| Pokémon Champions Celebration starts \|` | derived | `events[pokemon-champions-celebration-2026-12-08].window.start` |  |
| 257 | `\| 9 Dec \| New Legendary/Mega raid rotation; Raid` | derived | `rotations[five-star-raids-2026-12-07].entries[1].window.start`<br>`rotations[mega-raids-2026-12-07].entries[1].window.start`<br>`events[raid-hour-2026-12-09].window` |  |
| 258 | `\| 10 Dec \| Starly Spotlight Hour \|` | derived | `events[starly-spotlight-hour-2026-12-10].window` |  |
| 259 | `\| 11 Dec \| Minior Showers begins \|` | derived | `events[minior-showers-geminids-2026-12-11].window.start` |  |
| 260 | `\| 12–13 Dec \| December Community Day \|` | derived | `events[december-community-day-2026-12-12].window` |  |
| 261 | `\| 14 Dec \| Champions Celebration ends at 20:00 \|` | derived | `deadlines[deadline-champions-celebration-ends]` |  |
| 262 | `\| 16 Dec \| Minior Showers ends; event GO Pass re` | derived | `deadlines[deadline-minior-showers-ends]`<br>`deadlines[deadline-champions-pass-claim]` | "Rewards expire at 20:00" = the claim-by deadline. |
| 263 | `\| 19 Dec \| Clone Special Raid Day \|` | derived | `news[clone-special-raid-day-2026-12-19].occurs` |  |
| 264 | `\| 22–28 Dec \| Winter Holiday \|` | derived | `news[winter-holiday-2026-12-22].occurs` |  |
| 265 | `\| 26 Dec \| Chingling Hatch Day \|` | derived | `news[chingling-hatch-day-2026-12-26].occurs` |  |
| 267 | `**Bottom line:** this is a strong collector's we` | data | `bottomLine` |  |
| 269 | `*Briefing date: 6 December 2026. Times are state` | data | `generatedAt`<br>`timeContext.sourceZone`<br>`validationSummary.warnings[2]` | Briefing date 6 Dec 2026; time not stated, stored as 00:00Z. |
