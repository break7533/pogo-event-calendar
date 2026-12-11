// W1 acceptance: the shell works at 360/768/1280, by keyboard, with no serious axe violations.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { HOME_TITLE, SEASON_TITLE } from "./content.ts";

const PAGES = [
  { path: "", nav: "This week", title: HOME_TITLE },
  { path: "events", nav: "Events", title: "Event calendar" },
  { path: "news", nav: "News", title: "Coming soon" },
  { path: "season", nav: "Season", title: SEASON_TITLE },
];
const VIEWPORTS = [
  { name: "mobile", width: 360, height: 780 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 800 },
];

async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
    .map((violation) => `${violation.id} (${violation.impact}): ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`);
}

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.name} (${viewport.width}px)`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const entry of PAGES) {
      test(`/${entry.path}: renders, fits the width, no serious a11y issues`, async ({ page }) => {
        await page.goto(entry.path);
        await expect(page.getByRole("heading", { level: 1, name: entry.title })).toBeVisible();
        await expect(page).toHaveTitle(`${entry.nav} · GO Field Guide`);
        // Exactly one shell: a hydration mismatch would leave the server copy in place.
        await expect(page.getByRole("banner")).toHaveCount(1);
        await expect(page.getByRole("main")).toHaveCount(1);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBe(0);
        expect(await seriousViolations(page)).toEqual([]);
      });
    }

    test("navigates between the sections", async ({ page }) => {
      await page.goto("");
      const nav = page.getByRole("navigation", { name: "Primary" });
      const menu = page.getByRole("button", { name: "Menu" });
      for (const entry of [...PAGES.slice(1), PAGES[0]!]) {
        if (viewport.width < 640) {
          await menu.click();
          await expect(menu).toHaveAttribute("aria-expanded", "true");
        } else {
          await expect(menu).toBeHidden();
        }
        await nav.getByRole("link", { name: entry.nav }).click();
        await expect(page.getByRole("heading", { level: 1, name: entry.title })).toBeVisible();
        // On mobile the menu closes after the click, so the nav is hidden by then.
        const anyNav = page.getByRole("navigation", { name: "Primary", includeHidden: true });
        await expect(anyNav.getByRole("link", { name: entry.nav, includeHidden: true })).toHaveAttribute("aria-current", "page");
        if (viewport.width < 640) await expect(menu).toHaveAttribute("aria-expanded", "false");
      }
    });
  });
}

test.describe("direct loads (GitHub Pages behavior, see scripts/pages-preview.ts)", () => {
  test("a section without the trailing slash redirects and renders once", async ({ page }) => {
    await page.goto("events");
    await expect(page).toHaveURL(/\/pogo-event-calendar\/events\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(["Event calendar"]);
    await expect(page.getByRole("main")).toHaveCount(1);
  });

  test("an unknown path shows the 404 page inside the shell", async ({ page }) => {
    const response = await page.goto("no-such-page/deeper");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(["Page not found"]);
    await expect(page.getByRole("banner")).toHaveCount(1);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page).toHaveTitle("Page not found · GO Field Guide");
    await page.getByRole("link", { name: "Go to this week's briefing" }).click();
    await expect(page.getByRole("heading", { level: 1, name: HOME_TITLE })).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
});

test.describe("keyboard", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("skip link comes first, shows a visible focus ring and jumps to main", async ({ page }) => {
    await page.goto("");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    const ring = await skip.evaluate((element) => {
      const style = getComputedStyle(element);
      return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`;
    });
    expect(ring).toBe("solid 2px rgb(26, 95, 180)");
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
  });

  test("reaches the wordmark and every nav link with Tab", async ({ page }) => {
    await page.goto("");
    const order: string[] = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      order.push(await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ""));
    }
    expect(order).toEqual(["Skip to content", "GO Field Guide", "This week", "Events", "News", "Season"]);
  });
});

test.describe("mobile menu", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("opens with the keyboard, closes with Escape and returns focus", async ({ page }) => {
    await page.goto("");
    const menu = page.getByRole("button", { name: "Menu" });
    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav.getByRole("link", { name: "Events" })).toBeHidden();
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(nav.getByRole("link", { name: "Events" })).toBeVisible();
    const box = await nav.getByRole("link", { name: "Events" }).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    await page.keyboard.press("Escape");
    await expect(nav.getByRole("link", { name: "Events" })).toBeHidden();
    await expect(menu).toBeFocused();
  });
});
