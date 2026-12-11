import { render, screen } from "@testing-library/react";
import { createRoutesStub, MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { EventsPage } from "./EventsPage.tsx";
import { NewsPage } from "./NewsPage.tsx";
import { NotFoundPage } from "./NotFoundPage.tsx";
import { SeasonPage } from "./SeasonPage.tsx";
import { WeekPage } from "./WeekPage.tsx";

describe("pages", () => {
  it.each([
    ["WeekPage", () => <WeekPage week={null} />, "No briefing yet"],
    ["EventsPage", () => <EventsPage entries={[]} latestId={null} />, "Event calendar"],
    ["NewsPage", () => <NewsPage items={[]} latestId={null} />, "Coming soon"],
    ["SeasonPage", () => <SeasonPage seasons={[]} seasonId={null} byDate />, "Season not yet recorded"],
  ])("%s has one h1", (_name, Page, title) => {
    render(
      <MemoryRouter>
        <Page />
      </MemoryRouter>,
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
  });

  it("NotFoundPage links back to this week", () => {
    const Stub = createRoutesStub([{ path: "/", Component: () => <NotFoundPage /> }]);
    render(<Stub />);
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to this week's briefing" })).toHaveAttribute("href", "/");
  });
});
