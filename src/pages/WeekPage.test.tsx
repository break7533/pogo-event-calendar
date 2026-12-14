import { render, screen, within } from "@testing-library/react";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFixture } from "../../tests/support/fixtures.ts";
import { WeekSchema } from "../content/schema/index.ts";
import { WeekPage } from "./WeekPage.tsx";
import { civilToInstant, getViewerTimeZone } from "../lib/time/index.ts";

const real = WeekSchema.parse(JSON.parse(await readFile(path.resolve(import.meta.dirname, "../../content/weeks/2026-12-06.json"), "utf8")));
const fixture = WeekSchema.parse(await readFixture("weeks/2026-12-07.json"));

// These tests check the briefing as written, so the clock is pinned before both weeks start: the
// live view of the latest week (folds, promoted events, W9) is covered in WeekHistory.test.tsx.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(civilToInstant({ year: 2026, month: 12, day: 1, hour: 12, minute: 0 }, getViewerTimeZone()));
});
afterEach(() => vi.useRealTimers());

describe("WeekPage", () => {
  it.each([
    ["the first published week", real],
    ["the dev fixture", fixture],
  ])("renders %s from its JSON", (_name, week) => {
    render(<MemoryRouter><WeekPage week={week} /></MemoryRouter>);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: week.title })).toBeInTheDocument();
    expect(screen.getByText(week.intro)).toBeInTheDocument();

    const highlights = within(screen.getByRole("region", { name: "Highlights" })).getAllByRole("listitem");
    expect(highlights.map((item) => within(item).getByRole("heading", { level: 3 }).textContent)).toEqual(
      [...week.highlights].sort((a, b) => a.rank - b.rank).map((item) => item.title),
    );

    const expiring = within(screen.getByRole("region", { name: "Expiring" })).getAllByRole("listitem");
    expect(expiring).toHaveLength(week.deadlines.length);
    const worthDoing = within(screen.getByRole("region", { name: "Worth doing" })).getAllByRole("listitem");
    expect(worthDoing.map((item) => item.querySelector("strong")?.textContent)).toEqual([...week.priorities].sort((a, b) => a.rank - b.rank).map((item) => item.title));
  });

  it("shows one day group per day of the period, with the week's sessions", () => {
    render(<MemoryRouter><WeekPage week={real} /></MemoryRouter>);
    const glance = screen.getByRole("region", { name: "At a glance" });
    const days = within(glance).getAllByRole("heading", { level: 3 });
    expect(days.map((day) => day.querySelector("time")?.textContent)).toEqual([
      "Sun 6 Dec",
      "Mon 7 Dec",
      "Tue 8 Dec",
      "Wed 9 Dec",
      "Thu 10 Dec",
      "Fri 11 Dec",
      "Sat 12 Dec",
      "Sun 13 Dec",
    ]);
    expect(within(glance).getByText("Nothing scheduled.")).toBeInTheDocument();
    expect(within(glance).getAllByText("14:00–17:00")).toHaveLength(2);
  });

  it("names the detected season and lists deadlines in time order", () => {
    render(<MemoryRouter><WeekPage week={real} /></MemoryRouter>);
    expect(screen.getByText("Daydream Destinations")).toBeInTheDocument();
    // Deadlines are grouped by urgency against the real clock (passed ones fold away at the end),
    // so the order is checked inside each group, and every deadline is listed once.
    const region = screen.getByRole("region", { name: "Expiring" });
    const datetime = (item: HTMLElement) => item.querySelector("time")?.getAttribute("datetime") ?? "";
    for (const list of within(region).getAllByRole("list", { hidden: true })) {
      const times = within(list).getAllByRole("listitem", { hidden: true }).map(datetime);
      expect(times).toEqual([...times].sort());
    }
    expect(within(region).getAllByRole("listitem", { hidden: true })).toHaveLength(real.deadlines.length);
  });

  it.each([
    ["the first published week", real],
    ["the dev fixture", fixture],
  ])("links each highlight to its item on the page (%s)", (_name, week) => {
    const { container } = render(<MemoryRouter><WeekPage week={week} /></MemoryRouter>);
    const links = within(screen.getByRole("region", { name: "Highlights" })).getAllByRole("link");
    expect(links).toHaveLength(3);
    for (const link of links) {
      const target = link.getAttribute("href")?.slice(1) ?? "";
      expect(container.querySelector(`[id="${target}"]`), target).not.toBeNull();
    }
  });

  it("has no collapsed sections hiding times, except the folds for what is over", () => {
    const { container } = render(<MemoryRouter><WeekPage week={real} /></MemoryRouter>);
    expect(container.querySelectorAll("details:not([open]):not([data-over]) time")).toHaveLength(0);
  });

  it("says when no week is published yet", () => {
    render(<MemoryRouter><WeekPage week={null} /></MemoryRouter>);
    expect(screen.getByRole("heading", { level: 1, name: "No briefing yet" })).toBeInTheDocument();
  });
});
