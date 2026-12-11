import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFixture } from "../../tests/support/fixtures.ts";
import { calendarEntries, newsEntries } from "../content/aggregate.ts";
import { WeekSchema } from "../content/schema/index.ts";
import { civilToInstant, getViewerTimeZone } from "../lib/time/index.ts";
import { EventsPage } from "./EventsPage.tsx";
import { NewsPage } from "./NewsPage.tsx";

const week = WeekSchema.parse(await readFixture("probe/baseline-2026-12-06.json"));
const entries = calendarEntries([week]);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(civilToInstant({ year: 2026, month: 12, day: 11, hour: 12, minute: 0 }, getViewerTimeZone()));
});
afterEach(() => vi.useRealTimers());

const renderEvents = (url = "/events") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <EventsPage entries={entries} latestId={week.id} />
    </MemoryRouter>,
  );

describe("EventsPage", () => {
  it("groups by month and links each item to its week page", () => {
    renderEvents("/events?range=all");
    expect(screen.getByRole("heading", { level: 2, name: "December 2026" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Raid Hour" })).toHaveAttribute("href", "/#item-raid-hour-2026-12-09");
    expect(screen.getByText(`${entries.length} items`)).toBeInTheDocument();
  });

  it("defaults to upcoming: ended items are hidden, running ones come first as Ongoing", () => {
    renderEvents();
    const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
    expect(headings[0]).toBe("Ongoing");
    expect(headings).not.toContain("September 2026");
    expect(screen.queryByRole("link", { name: "Raid Hour" })).toBeNull();
    expect(within(screen.getByRole("group", { name: "Range" })).getByRole("link", { name: "Upcoming" })).toHaveAttribute("aria-current", "true");
  });

  it("filters by category from the URL", () => {
    renderEvents("/events?category=raid-day&range=all");
    const rows = screen.getAllByRole("listitem");
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row).toHaveTextContent("Raid Day");
    expect(screen.getByRole("combobox", { name: "Category" })).toHaveValue("raid-day");
    expect(screen.getByText(/items? in Raid Day$/)).toBeInTheDocument();
  });

  it("keeps the category when the range changes, and drops the default range from the URL", () => {
    renderEvents("/events?category=raid-day&range=all");
    const ranges = within(screen.getByRole("group", { name: "Range" }));
    expect(ranges.getByRole("link", { name: "Next 30 days" })).toHaveAttribute("href", "/events?category=raid-day&range=30d");
    expect(ranges.getByRole("link", { name: "Upcoming" })).toHaveAttribute("href", "/events?category=raid-day");
  });
});

describe("NewsPage", () => {
  it("lists dated news, each linked to its briefing", () => {
    render(
      <MemoryRouter>
        <NewsPage items={newsEntries([week])} latestId={week.id} />
      </MemoryRouter>,
    );
    const dated = screen.getByRole("region", { name: "Dated" });
    expect(within(dated).getAllByRole("article")).toHaveLength(week.news.length);
    expect(within(dated).getAllByRole("link", { name: "In the briefing for the week of 6 December 2026" })[0]).toHaveAttribute("href", expect.stringMatching(/^\/#item-/));
    expect(screen.queryByRole("region", { name: "Dates or details pending" })).toBeNull();
  });
});
