// @vitest-environment node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { WeekSchema, type Week } from "../content/schema/index.ts";
import { fetchLeekDuckEvents, leekDuckIssues, parseLeekDuckEvents, relevantItems } from "./leekduck.ts";

const root = path.resolve(import.meta.dirname, "../..");
const html = await readFile(path.join(root, "tests/fixtures/leekduck/events-2026-12-12.html"), "utf8");
const real: Week = WeekSchema.parse(JSON.parse(await readFile(path.join(root, "content/weeks/2026-12-06.json"), "utf8")));
const items = parseLeekDuckEvents(html);
const titles = (list: { title: string }[]) => list.map((item) => item.title);

describe("parseLeekDuckEvents", () => {
  it("reads each entry once, with type, dates and an absolute URL", () => {
    expect(items.filter((item) => item.title === "December Community Day 2026")).toHaveLength(1);
    expect(items.find((item) => item.title === "December Community Day 2026")).toEqual({
      id: "2026-12-12-december-communityday2026",
      type: "community-day",
      title: "December Community Day 2026",
      start: "2026-12-12T14:00:00",
      end: "2026-12-13T17:00:00",
      url: "https://leekduck.com/events/december-communityday2026/",
    });
  });

  it("drops the season suffix of GO Battle League entries and decodes entities", () => {
    expect(titles(items)).toContain("Great League: Mega Edition and Mountain Cup: Great League Edition");
    const entity = parseLeekDuckEvents(
      '<span class="event-header-item-wrapper" data-event-type="event" data-event-occurrence-id="x"><a class="event-item-link" href="/events/x/"><h2>New Year&#39;s 2027 &amp; more</h2></a></span>',
    );
    expect(titles(entity)).toEqual(["New Year's 2027 & more"]);
  });
});

describe("relevantItems", () => {
  it("keeps what is active in the period or starts up to NEWS_END, tours at any distance", () => {
    const relevant = titles(relevantItems({ startsOn: "2026-12-13", endsOn: "2026-12-20" }, items));
    expect(relevant).not.toContain("Starly Spotlight Hour"); // ended 10 Dec
    expect(relevant).not.toContain("Daydream Destinations"); // the season
    expect(relevant).not.toContain("Minior Showers: Eta Aquariids 2027"); // after NEWS_END
    expect(relevant).toContain("Pokémon GO Tour: Alola - Kaohsiung 2027");
    expect(relevant).toContain("December Community Day 2026");
  });
});

describe("leekDuckIssues (the first published week against the list of 12 Dec)", () => {
  const missing = (week: Week) => leekDuckIssues(week, items, "content/weeks/2026-12-06.json").map((issue) => /"([^"]+)"/.exec(issue.message)?.[1]);

  it("matches events, pools by Pokémon or league, news by title, raids by start day, and lists the rest", () => {
    // Covered: Community Day, the Champions event and raids (by start day), Mega Gengar, Dynamax
    // Eevee, Ho-Oh, Choose Your Path, both league rotations of the period, New Year's, GO Tour.
    expect(missing(real)).toEqual([
      "Dynamax Magikarp during Max Monday",
      "Master League: Mega Edition and Holiday Cup: Great League Edition",
      "Tornadus (Therian Forme), Thundurus (Therian Forme), and Landorus (Therian Forme) Raid Hour",
      "Plusle and Minun Spotlight Hour",
      "Great League: Mega Edition, Ultra League: Mega Edition, and Master League: Mega Edition",
      "Great League: Mega Edition and Fighting Cup: Great League Edition",
      "Ultra League: Mega Edition and Jungle Cup: Great League Edition",
    ]);
  });

  it("accepts an explanation line in validationSummary.warnings", () => {
    const explained = {
      ...real,
      validationSummary: { ...real.validationSummary, warnings: [...real.validationSummary.warnings, "Leek Duck: left out Plusle and Minun Spotlight Hour: announced after this briefing."] },
    };
    expect(missing(explained)).not.toContain("Plusle and Minun Spotlight Hour");
    expect(missing(explained)).toHaveLength(6);
  });

  it("warns with the entry's page and the way to explain it", () => {
    const [first] = leekDuckIssues(real, items, "f.json");
    expect(first).toMatchObject({ level: "warning", rule: "leekduck-missing", file: "f.json" });
    expect(first?.message).toContain("https://leekduck.com/events/max-mondays-2026-12-28/");
    expect(first?.message).toContain('"Leek Duck: left out Dynamax Magikarp during Max Monday: <reason>"');
  });
});

describe("fetchLeekDuckEvents", () => {
  it("returns the parsed list, or null when the page fails or has no entries", async () => {
    const ok = (body: string, status = 200) => (async () => new Response(body, { status })) as unknown as typeof fetch;
    expect(await fetchLeekDuckEvents(ok(html))).toHaveLength(items.length);
    expect(await fetchLeekDuckEvents(ok("", 403))).toBeNull();
    expect(await fetchLeekDuckEvents(ok("<html></html>"))).toBeNull();
    expect(await fetchLeekDuckEvents((async () => Promise.reject(new Error("offline"))) as unknown as typeof fetch)).toBeNull();
  });
});
