import { render, screen, within } from "@testing-library/react";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectedTextsAt, normalize, readCoverageRows } from "../../../tests/support/coverage.ts";
import { readFixture } from "../../../tests/support/fixtures.ts";
import { VERIFICATION_NOTICES } from "../../content/labels.ts";
import { WeekSchema, type Week } from "../../content/schema/index.ts";
import { NewsPage } from "../../pages/NewsPage.tsx";
import { WeekPage } from "../../pages/WeekPage.tsx";
import { civilToInstant, getViewerTimeZone } from "../../lib/time/index.ts";

const real = WeekSchema.parse(JSON.parse(await readFile(path.resolve(import.meta.dirname, "../../../content/weeks/2026-12-06.json"), "utf8")));
const fixture = WeekSchema.parse(await readFixture("weeks/2026-12-07.json"));

// These tests check the briefing as written, so the clock is pinned before both weeks start: the
// live view of the latest week (folds, promoted events, W9) is covered in WeekHistory.test.tsx.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(civilToInstant({ year: 2026, month: 12, day: 1, hour: 12, minute: 0 }, getViewerTimeZone()));
});
afterEach(() => vi.useRealTimers());

// The dev fixture is not a published week, so the aggregation skips it: build its News page entries here.
const fixtureNews = fixture.news.map((item) => ({
  ...item,
  weekId: fixture.id,
  sources: fixture.sources.filter((source) => item.sourceIds.includes(source.id)),
}));

const region = (name: string) => screen.getByRole("region", { name });
const h3s = (name: string) => within(region(name)).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);

describe("featured and other events", () => {
  it.each([
    ["the first published week", real],
    ["the dev fixture", fixture],
  ])("shows every event once: featured in order, the rest by start, GO Passes under Passes (%s)", (_name, week: Week) => {
    render(<MemoryRouter><WeekPage week={week} /></MemoryRouter>);
    const byId = new Map(week.events.map((event) => [event.id, event]));
    expect(h3s("Featured")).toEqual(week.featuredEventIds.map((id) => byId.get(id)?.title));
    const passEvents = week.events.filter((event) => event.category === "go-pass" && event.pass);
    const others = week.events.filter((event) => !week.featuredEventIds.includes(event.id) && !passEvents.includes(event));
    expect(h3s("Other events").sort()).toEqual(others.map((event) => event.title).sort());
    for (const event of passEvents) expect(h3s("Passes")).toContain(event.title);
  });

  it("keeps every time outside closed sections (the folds for what is over excepted)", () => {
    const { container } = render(<MemoryRouter><WeekPage week={fixture} /></MemoryRouter>);
    expect(container.querySelectorAll("details").length).toBeGreaterThan(0);
    expect(container.querySelectorAll("details:not([open]):not([data-over]) time")).toHaveLength(0);
  });

  it("groups Community Day bonuses by window, open, and shows the day columns", () => {
    render(<MemoryRouter><WeekPage week={fixture} /></MemoryRouter>);
    const card = screen.getByRole("article", { name: "December Community Day" });
    expect(within(card).getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent)).toEqual(
      expect.arrayContaining(["Saturday 12 December", "Sunday 13 December"]),
    );
    expect(within(card).getByRole("heading", { level: 4, name: "Bonuses" })).toBeInTheDocument();
    expect(within(card).getByRole("heading", { level: 4, name: "Bonuses" }).closest("details")).toBeNull();
    expect(within(card).getAllByText(/^During /, { selector: "p" }).length).toBeGreaterThanOrEqual(2);
    expect(within(card).getAllByText("Rarer")).toHaveLength(3);
  });
});

describe("rotations and passes", () => {
  it("lists each rotation with its entries and times", () => {
    render(<MemoryRouter><WeekPage week={real} /></MemoryRouter>);
    expect(h3s("Raids and battles")).toEqual(real.rotations.map((rotation) => rotation.title));
    const shadow = screen.getByRole("article", { name: "Shadow Raid Rotation" });
    expect(within(shadow).getByText("Shadow Dialga")).toBeInTheDocument();
  });

  it("shows pass rewards, milestones (Deluxe marked) and claim dates", () => {
    render(<MemoryRouter><WeekPage week={fixture} /></MemoryRouter>);
    const pass = screen.getByRole("article", { name: "Pokémon Champions Celebration: event pass" });
    expect(within(pass).getByRole("table")).toBeInTheDocument();
    expect(within(pass).getByText("Deluxe (paid)")).toBeInTheDocument();
    expect(within(pass).getByText(/Claim unlocked rewards by/)).toBeInTheDocument();
    // The event card links to its pass.
    const card = screen.getByRole("article", { name: "Pokémon Champions Celebration" });
    expect(within(card).getByRole("link", { name: "Event pass: free rewards and milestones" })).toHaveAttribute("href", "#pass-pokemon-champions-celebration-2026-12-08");
  });
});

describe("verification", () => {
  it("states a shared level once and labels nothing (dev fixture: all unverified)", () => {
    render(<MemoryRouter><WeekPage week={fixture} /></MemoryRouter>);
    expect(screen.getByText(VERIFICATION_NOTICES.unverified)).toBeInTheDocument();
    expect(screen.queryByText("Unverified")).toBeNull();
  });

  it("labels only the exceptions when levels differ, and links each item's sources", () => {
    render(<MemoryRouter><WeekPage week={real} /></MemoryRouter>);
    expect(screen.queryByText(VERIFICATION_NOTICES["single-source"])).toBeNull();
    expect(screen.getAllByText("Single source").length).toBeGreaterThan(0);
    expect(screen.queryByText("Official")).toBeNull();
    const card = screen.getByRole("article", { name: "December Community Day 2026" });
    const sources = within(card).getByText(/^Sources \(\d+\)$/);
    expect(sources.closest("details")?.querySelectorAll("a[href^='https://']").length).toBeGreaterThan(0);
  });
});

describe("fixture coverage (W3 done when: every line of docs/fixture-coverage.md is visible)", () => {
  // W8: news after the week lives on the News page, so the rows are checked on both pages.
  it("shows every text each row points at (editor notes excepted), on This week or News", async () => {
    const { container } = render(
      <MemoryRouter>
        <WeekPage week={fixture} />
        <NewsPage items={fixtureNews} latestId={fixture.id} />
      </MemoryRouter>,
    );
    const page = normalize(container.textContent ?? "");
    const rows = (await readCoverageRows()).filter((row) => row.kind !== "layout");
    expect(rows.length).toBeGreaterThan(150);
    const missing = rows.flatMap((row) =>
      row.paths.flatMap((p) => expectedTextsAt(fixture, p).filter((text) => !page.includes(normalize(text))).map((text) => `${row.line} ${p}: ${text}`)),
    );
    expect(missing).toEqual([]);
  });

  it("never shows editor notes (validationSummary)", () => {
    const { container } = render(<MemoryRouter><WeekPage week={real} /></MemoryRouter>);
    const page = normalize(container.textContent ?? "");
    for (const note of [...real.validationSummary.warnings, ...real.validationSummary.unresolved]) expect(page).not.toContain(normalize(note));
  });
});
