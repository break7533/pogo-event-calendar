// W2 acceptance: "/" renders the latest week from JSON: header, highlights, deadlines aside
// (side column on desktop, inline on mobile) and one "At a glance" group per day.
// W8: the aside sits beside the featured cards; days before today may fold (data-over).
import { expect, test, type Page } from "@playwright/test";
import { HOME_TITLE, latestWeek, PERIOD_DAYS } from "./content.ts";

test.skip(!latestWeek, "no published week in content/weeks/");

const box = async (page: Page, name: string) => {
  const found = await page.getByRole("region", { name }).boundingBox();
  if (!found) throw new Error(`No box for region "${name}"`);
  return found;
};

test.describe("this week", () => {
  for (const viewport of [
    { name: "mobile", width: 360, height: 780 },
    { name: "tablet", width: 768, height: 1024 },
  ]) {
    test(`${viewport.name}: deadlines follow the highlights, before the timeline`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("");
      await expect(page.getByRole("heading", { level: 1, name: HOME_TITLE })).toBeVisible();
      const highlights = await box(page, "Highlights");
      const expiring = await box(page, "Expiring");
      const glance = await box(page, "At a glance");
      expect(expiring.y).toBeGreaterThan(highlights.y + highlights.height - 1);
      expect(glance.y).toBeGreaterThan(expiring.y + expiring.height - 1);
    });
  }

  test("desktop: deadlines sit in a sticky side column beside the featured cards", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("");
    const featured = await box(page, "Featured");
    const expiring = await box(page, "Expiring");
    expect(expiring.x).toBeGreaterThan(featured.x + featured.width);
    // W8: Worth doing comes first, so the featured band starts lower.
    await page.mouse.wheel(0, 2000);
    await expect.poll(async () => (await box(page, "Expiring")).y).toBeLessThan(200);
  });

  test("one group per day of the period, and no times hidden in closed sections but the folds for what is over", async ({ page }) => {
    await page.goto("");
    const glance = page.getByRole("region", { name: "At a glance" });
    await expect(glance.getByRole("heading", { level: 3, includeHidden: true })).toHaveCount(PERIOD_DAYS);
    await expect(page.locator("details:not([open]):not([data-over]) time")).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Highlights" }).getByRole("listitem")).toHaveCount(3);
  });

  test("featured cards and rotations come from the week file", async ({ page }) => {
    await page.goto("");
    const featured = page.getByRole("region", { name: "Featured" });
    await expect(featured.getByRole("article")).toHaveCount(latestWeek?.featuredEventIds.length ?? 0);
    const rotations = page.getByRole("region", { name: "Raids and battles" });
    await expect(rotations.getByRole("heading", { level: 3 })).toHaveText(latestWeek?.rotations.map((rotation) => rotation.title) ?? []);
  });

  test("a highlight link jumps to its item", async ({ page }) => {
    await page.goto("");
    const link = page.getByRole("region", { name: "Highlights" }).getByRole("link").first();
    const target = (await link.getAttribute("href")) ?? "";
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${target}$`));
    await expect(page.locator(target)).toBeInViewport();
  });

  test("the rest of the briefing follows: worth doing, sources and notes, and a link to News", async ({ page }) => {
    await page.goto("");
    // Right now (latest week, after mount) or Key dates.
    await expect(page.getByRole("region", { name: /^(Right now|Key dates)$/ })).toBeVisible();
    for (const name of ["Worth doing", "Raids and battles", "Sources and notes"]) {
      await expect(page.getByRole("region", { name, exact: true })).toBeVisible();
    }
    // W8: no Coming soon on This week; announced events live on the News page.
    await expect(page.getByRole("region", { name: "Coming soon" })).toHaveCount(0);
    if (latestWeek?.news.length) await expect(page.getByRole("link", { name: /see News$/ })).toHaveAttribute("href", /\/news\/?$/);
  });

  test("a closed section opens with the keyboard", async ({ page }) => {
    await page.goto("");
    const summary = page.getByRole("region", { name: "Featured" }).locator("summary").first();
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(summary.locator("xpath=..")).toHaveAttribute("open", "");
  });

  test("hydrates without errors in another time zone", async ({ browser }) => {
    const context = await browser.newContext({ timezoneId: "Asia/Tokyo" });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("");
    await expect(page.getByRole("heading", { level: 1, name: HOME_TITLE })).toBeVisible();
    await expect(page.getByRole("main")).toHaveCount(1);
    expect(errors).toEqual([]);
    await context.close();
  });

  test("loads the week on client-side navigation (prerendered .data file)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("events");
    const data = page.waitForResponse((response) => response.url().endsWith("/_.data"));
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "This week" }).click();
    expect((await data).status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: HOME_TITLE })).toBeVisible();
    await expect(page.getByRole("region", { name: "At a glance" })).toBeVisible();
  });
});
