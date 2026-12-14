// "/weeks/:id" behavior (W4): prev/next at both ends, notices, live labels only on the latest week.
// W8: the Right now panel and the folds for what is over.
import { render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WeekSchema } from "../content/schema/index.ts";
import type { WeekRef } from "../content/weeks.ts";
import { civilToInstant, getViewerTimeZone } from "../lib/time/index.ts";
import { WeekPage } from "./WeekPage.tsx";

const real = WeekSchema.parse(JSON.parse(await readFile(path.resolve(import.meta.dirname, "../../content/weeks/2026-12-06.json"), "utf8")));
const previous: WeekRef = { id: "2026-11-29", startsOn: "2026-11-29", endsOn: "2026-12-06", title: "Earlier", latest: false };
const next: WeekRef = { id: "2026-12-13", startsOn: "2026-12-13", endsOn: "2026-12-20", title: "Later", latest: true };

/** Saturday 12 Dec, 15:00 in the test zone: Community Day's first session is running. */
const saturday = () => civilToInstant({ year: 2026, month: 12, day: 12, hour: 15, minute: 0 }, getViewerTimeZone());
const afterTheWeek = () => civilToInstant({ year: 2026, month: 12, day: 14, hour: 9, minute: 0 }, getViewerTimeZone());

const renderAt = (instant: number, props: Partial<Parameters<typeof WeekPage>[0]> = {}) => {
  vi.setSystemTime(instant);
  return render(
    <MemoryRouter>
      <WeekPage week={real} {...props} />
    </MemoryRouter>,
  );
};

beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => vi.useRealTimers());

describe("week navigation", () => {
  it("links to both neighbours; the latest one is the home page", () => {
    renderAt(saturday(), { previous, next, isLatest: false });
    const nav = screen.getByRole("navigation", { name: "Week" });
    expect(nav.querySelector("a[rel=prev]")).toHaveAttribute("href", "/weeks/2026-11-29");
    expect(nav.querySelector("a[rel=next]")).toHaveAttribute("href", "/");
    expect(nav).toHaveTextContent("29 Nov – 6 Dec");
  });

  it("shows no nav for the only week, and only the existing side at each end", () => {
    const { unmount } = renderAt(saturday());
    expect(screen.queryByRole("navigation", { name: "Week" })).toBeNull();
    unmount();
    renderAt(saturday(), { previous });
    const nav = screen.getByRole("navigation", { name: "Week" });
    expect(nav.querySelector("a[rel=prev]")).not.toBeNull();
    expect(nav.querySelector("a[rel=next]")).toBeNull();
  });
});

describe("live labels (latest week only)", () => {
  it("marks today, running sessions, ended rows and passed deadlines on the latest week", () => {
    const { container } = renderAt(saturday());
    expect(container.querySelector("[aria-current=date]")).toHaveTextContent("Sat 12 Dec");
    expect(screen.getByText("Today")).toBeInTheDocument();
    expect(screen.getAllByText("Happening now").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ended").length).toBeGreaterThan(0);
    expect(screen.queryByText(/^Passed/)).toBeNull();
  });

  it("never shows them on an older week", () => {
    const { container } = renderAt(saturday(), { isLatest: false, next });
    expect(container.querySelector("[aria-current=date]")).toBeNull();
    for (const label of ["Today", "Happening now", "Ended"]) expect(screen.queryByText(label)).toBeNull();
    expect(screen.queryByText(/^Passed/)).toBeNull();
    expect(screen.getByText(/Older briefing for 6–13 Dec/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See this week's briefing" })).toHaveAttribute("href", "/");
  });

  it("says when the latest week is over, and marks its passed deadlines", () => {
    renderAt(afterTheWeek());
    expect(screen.getByText("This briefing has ended. The next one is on its way.")).toBeInTheDocument();
    expect(screen.getAllByText(/^Passed · /).length).toBeGreaterThan(0);
  });
});

describe("new since last week", () => {
  it("labels only the items in newIds", () => {
    renderAt(saturday(), { newIds: ["raid-hour-2026-12-09"], previous });
    expect(screen.getAllByText("New this week")).toHaveLength(1);
    expect(screen.getByRole("article", { name: "Raid Hour" })).toHaveTextContent("New this week");
  });
});

describe("right now and what is over (W8)", () => {
  const folds = (container: HTMLElement) =>
    [...container.querySelectorAll("details[data-over] > summary")].map((summary) => summary.textContent);

  it("shows what runs now and next on the latest week, and folds what is over", () => {
    const { container } = renderAt(saturday());
    const items = within(screen.getByRole("region", { name: "Right now" })).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent(/^Happening now · Sat 12 Dec · 14:00–17:00December Community Day 2026/);
    expect(items.at(-1)).toHaveTextContent(/^Next · /);
    // No deadline has passed yet on Saturday. Folded: one ended pool in three rotations, the days
    // before today, and the four other events that have ended (featured cards never fold).
    expect(folds(container)).toEqual(["Already over (1)", "Already over (1)", "Already over (1)", "Earlier this week (6 days)", "Already over (4)"]);
    const earlier = [...container.querySelectorAll("details[data-over]")].find((details) => details.querySelector("summary")?.textContent?.startsWith("Earlier"));
    expect([...(earlier?.querySelectorAll("h3 time") ?? [])].map((time) => time.textContent)).toEqual([
      "Sun 6 Dec",
      "Mon 7 Dec",
      "Tue 8 Dec",
      "Wed 9 Dec",
      "Thu 10 Dec",
      "Fri 11 Dec",
    ]);
    expect(container.querySelectorAll("details:not([open]):not([data-over]) time")).toHaveLength(0);
  });

  it("shows the featured events' dates and folds nothing on an older week", () => {
    const { container } = renderAt(saturday(), { isLatest: false, next });
    expect(screen.queryByRole("region", { name: "Right now" })).toBeNull();
    const keyDates = within(screen.getByRole("region", { name: "Key dates" })).getAllByRole("link");
    expect(keyDates.map((link) => link.getAttribute("href"))).toEqual(real.featuredEventIds.map((id) => `#item-${id}`));
    expect(folds(container)).toEqual([]);
  });

  it("unfolds the days once the week is over, and folds its passed deadlines", () => {
    const { container } = renderAt(afterTheWeek());
    expect(screen.getByRole("region", { name: "Key dates" })).toBeInTheDocument();
    // Community Day was featured; once it has ended it folds with the other events (W9).
    expect(folds(container)).toEqual(["Passed (1)", "Already over (1)", "Already over (1)", "Already over (1)", "Already over (5)"]);
    const expiring = screen.getByRole("region", { name: "Expiring" });
    expect(expiring.querySelector("details[data-over]")).toHaveTextContent("Kingambit");
  });
});

describe("what has ended leaves the top (W9)", () => {
  const thisWeek = WeekSchema.parse(JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../../content/weeks/2026-12-13.json"), "utf8")));
  /** Monday 14 Dec, 09:00: Community Day (featured, highlight 2, priority 1) has ended. */
  const monday = () => civilToInstant({ year: 2026, month: 12, day: 14, hour: 9, minute: 0 }, getViewerTimeZone());
  const renderWeek = (isLatest: boolean) => {
    vi.setSystemTime(monday());
    return render(
      <MemoryRouter>
        <WeekPage week={thisWeek} isLatest={isLatest} />
      </MemoryRouter>,
    );
  };
  const featuredTitles = () => within(screen.getByRole("region", { name: "Featured" })).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);

  it("moves an ended featured event to Already over and promotes the next ranked event", () => {
    renderWeek(true);
    expect(featuredTitles()).toEqual(["Clone Special Raid Day", "Pokémon Champions Celebration Event 2026", "Ho-Oh Raid Hour"]);
    const over = within(screen.getByRole("region", { name: "Other events" })).getByText(/^Already over/).closest("details");
    expect(over).toHaveTextContent("December Community Day 2026");
    expect(within(screen.getByRole("region", { name: "Other events" })).queryAllByRole("heading", { name: "Ho-Oh Raid Hour" })).toHaveLength(0);
  });

  it("replaces the ended highlight and moves the ended priority last", () => {
    renderWeek(true);
    const highlights = within(screen.getByRole("region", { name: "Highlights" })).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);
    expect(highlights).toEqual(["Clone Special Raid Day", "Ho-Oh in five-star raids", "Ho-Oh Raid Hour"]);
    const priorities = within(screen.getByRole("region", { name: "Worth doing" })).getAllByRole("listitem");
    expect(priorities.at(-1)).toHaveTextContent(/^EndedCommunity Day evolutions/);
    expect(priorities.at(-1)).toHaveAttribute("data-ended");
  });

  it("leaves older weeks as the briefing wrote them", () => {
    renderWeek(false);
    expect(featuredTitles()).toEqual(["Clone Special Raid Day", "December Community Day 2026", "Pokémon Champions Celebration Event 2026"]);
    expect(within(screen.getByRole("region", { name: "Highlights" })).getAllByRole("heading", { level: 3 })[1]).toHaveTextContent("Community Day, day two");
  });
});
