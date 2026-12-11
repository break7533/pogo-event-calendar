// "/weeks/:id" behavior (W4): prev/next at both ends, notices, live labels only on the latest week.
import { render, screen } from "@testing-library/react";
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
