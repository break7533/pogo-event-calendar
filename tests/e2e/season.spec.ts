// W6: the season palette is applied before the first paint; neutral when no season applies.
import { expect, test } from "@playwright/test";
import { SEASON_COUNT, SEASON_TITLE } from "./content.ts";

test("the theme style is set by the head script, before the app hydrates", async ({ page }) => {
  await page.goto("");
  // The inline script creates <style id="season-theme"> during parsing (empty = neutral palette).
  await expect(page.locator("head style#season-theme")).toHaveCount(1);
  const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--season-primary").trim());
  expect(primary).toMatch(/^#[0-9a-fA-F]{6}$/);
});

test("/season shows the recorded season, or the not-recorded state with the briefing's season", async ({ page }) => {
  await page.goto("season/");
  await expect(page.getByRole("heading", { level: 1, name: SEASON_TITLE })).toBeVisible();
  if (SEASON_COUNT === 0) {
    await expect(page.locator("head style#season-theme")).toHaveText("");
    await expect(page.getByRole("region", { name: "From the latest briefing" })).toBeVisible();
  }
});

test("no console warnings or errors in the production build", async ({ page }) => {
  const messages: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "warning" || message.type() === "error") messages.push(message.text());
  });
  for (const path of ["", "season/", "events/"]) await page.goto(path);
  expect(messages).toEqual([]);
});
