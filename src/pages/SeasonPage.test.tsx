import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFixture } from "../../tests/support/fixtures.ts";
import { SeasonSchema, WeekSchema, type Season } from "../content/schema/index.ts";
import { civilToInstant, getViewerTimeZone } from "../lib/time/index.ts";
import { SeasonPage } from "./SeasonPage.tsx";

const example = SeasonSchema.parse(await readFixture("seasons/example-season.json"));
const later: Season = { ...example, id: "later-season", name: "Later Season", startsAt: { kind: "local", at: "2027-03-01T10:00" }, endsAt: { kind: "local", at: "2027-06-01T10:00" } };
const week = WeekSchema.parse(await readFixture("probe/baseline-2026-12-06.json"));
const detected = week.season.detected?.[0] ?? null;

const renderPage = (props: Parameters<typeof SeasonPage>[0]) =>
  render(
    <MemoryRouter>
      <SeasonPage {...props} />
    </MemoryRouter>,
  );

afterEach(() => vi.useRealTimers());

describe("SeasonPage", () => {
  it("says the season is not recorded and shows what the briefing detected", () => {
    renderPage({ seasons: [], seasonId: null, byDate: true, detected });
    expect(screen.getByRole("heading", { level: 1, name: "Season not yet recorded" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "From the latest briefing" })).toHaveTextContent(detected!.name);
  });

  it("shows a pinned season with its bonuses and sources", () => {
    renderPage({ seasons: [example], seasonId: "example-season" });
    expect(screen.getByRole("heading", { level: 1, name: "Example Season" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Bonuses" })).toHaveTextContent("Test fixture only");
    expect(screen.getByRole("link", { name: "Official season page" })).toHaveAttribute("href", "https://example.com/news/example-season");
  });

  it("picks the season by the viewer's date and links the next one", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(civilToInstant({ year: 2026, month: 12, day: 11, hour: 12, minute: 0 }, getViewerTimeZone()));
    renderPage({ seasons: [later, example], seasonId: null, byDate: true });
    expect(screen.getByRole("heading", { level: 1, name: "Example Season" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Later Season" })).toHaveAttribute("href", "/seasons/later-season");
  });
});
