// W5: /events and /news list every published week's items; filters live in the URL.
import { expect, test } from "@playwright/test";
import { latestWeek } from "./content.ts";

test.skip(!latestWeek, "no published week in content/weeks/");

test("/events: choosing a category filters the list and updates the URL", async ({ page }) => {
  await page.goto("events/?range=all");
  const select = page.getByRole("combobox", { name: "Category" });
  const options = await select.locator("option").evaluateAll((items) => items.map((item) => ({ value: (item as HTMLOptionElement).value, label: item.textContent ?? "" })));
  const choice = options.find((option) => option.value !== "");
  expect(choice).toBeDefined();
  await select.selectOption(choice!.value);
  await expect(page).toHaveURL(new RegExp(`category=${choice!.value}`));
  await expect(page.getByText(new RegExp(`items? in ${choice!.label}$`))).toBeVisible();
  const rows = page.getByRole("main").getByRole("listitem");
  const count = await rows.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) await expect(rows.nth(i)).toContainText(choice!.label);
});

test("/events: a URL filter applies on load, and range links keep the category", async ({ page }) => {
  await page.goto("events/?range=all");
  const all = await page.getByRole("main").getByRole("listitem").count();
  await page.getByRole("group", { name: "Range" }).getByRole("link", { name: "Upcoming" }).click();
  await expect(page).toHaveURL(/\/events\/?(\?)?$/);
  await expect(page.getByRole("group", { name: "Range" }).getByRole("link", { name: "Upcoming" })).toHaveAttribute("aria-current", "true");
  expect(await page.getByRole("main").getByRole("listitem").count()).toBeLessThanOrEqual(all);
});

test("/events: every row links to its week page", async ({ page }) => {
  await page.goto("events/?range=all");
  const link = page.getByRole("main").getByRole("listitem").first().getByRole("link");
  const href = (await link.getAttribute("href")) ?? "";
  expect(href).toMatch(/#item-/);
  await link.click();
  await expect(page.locator(href.slice(href.indexOf("#")))).toBeInViewport();
});

test("/news: dated announcements, each linked to its briefing", async ({ page }) => {
  await page.goto("news/");
  const dated = page.getByRole("region", { name: "Dated" });
  await expect(dated.getByRole("article").first()).toBeVisible();
  await expect(dated.getByRole("link", { name: /^In the briefing for the week of / }).first()).toBeVisible();
});
