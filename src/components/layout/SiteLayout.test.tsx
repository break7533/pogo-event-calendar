import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";
import { DISCLAIMER } from "./nav.ts";
import { SiteLayout } from "./SiteLayout.tsx";

function renderAt(path: string) {
  const Page = () => (
    <SiteLayout>
      <h1>Page</h1>
    </SiteLayout>
  );
  const Stub = createRoutesStub(["/", "/events", "/news", "/season"].map((route) => ({ path: route, Component: Page })));
  return render(<Stub initialEntries={[path]} />);
}

describe("SiteLayout", () => {
  it("has the page landmarks and a skip link to main", () => {
    renderAt("/");
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
    expect(screen.getByRole("contentinfo")).toHaveTextContent(DISCLAIMER);
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
  });

  it("lists the four sections and marks the current one", () => {
    renderAt("/events");
    const nav = within(screen.getByRole("navigation", { name: "Primary" }));
    expect(nav.getAllByRole("link").map((link) => link.textContent)).toEqual(["This week", "Events", "News", "Season"]);
    expect(nav.getByRole("link", { name: "Events" })).toHaveAttribute("aria-current", "page");
    expect(nav.getByRole("link", { name: "This week" })).not.toHaveAttribute("aria-current");
  });

  it("only marks This week on the home page", () => {
    renderAt("/");
    const nav = within(screen.getByRole("navigation", { name: "Primary" }));
    expect(nav.getByRole("link", { name: "This week" })).toHaveAttribute("aria-current", "page");
  });
});

describe("mobile menu", () => {
  it("toggles, closes on Escape and returns focus to the button", () => {
    renderAt("/");
    const button = screen.getByRole("button", { name: "Menu" });
    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveAttribute("aria-controls", nav.id);

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(nav).toHaveAttribute("data-open", "true");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("closes when a link is chosen", () => {
    renderAt("/");
    const button = screen.getByRole("button", { name: "Menu" });
    fireEvent.click(button);
    fireEvent.click(within(screen.getByRole("navigation", { name: "Primary" })).getByRole("link", { name: "News" }));
    expect(button).toHaveAttribute("aria-expanded", "false");
  });
});
