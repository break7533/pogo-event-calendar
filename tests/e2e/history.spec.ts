// W4: every published week has its own page at /weeks/<id>; unknown ids are 404s.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { latestWeek, PUBLISHED_IDS } from "./content.ts";

test.skip(!latestWeek, "no published week in content/weeks/");

const period = (startsOn: string, endsOn: string) => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const [y1, m1, d1] = startsOn.split("-").map(Number) as [number, number, number];
  const [y2, m2, d2] = endsOn.split("-").map(Number) as [number, number, number];
  if (y1 !== y2) return `${d1} ${months[m1 - 1]} ${y1} – ${d2} ${months[m2 - 1]} ${y2}`;
  return m1 === m2 ? `${d1}–${d2} ${months[m2 - 1]}` : `${d1} ${months[m1 - 1]} – ${d2} ${months[m2 - 1]}`;
};

for (const viewport of [
  { width: 360, height: 780 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
]) {
  test(`/weeks/<latest> loads directly at ${viewport.width}px`, async ({ page }) => {
    const week = latestWeek!;
    await page.setViewportSize(viewport);
    await page.goto(`weeks/${week.id}/`);
    await expect(page.getByRole("heading", { level: 1, name: week.title })).toBeVisible();
    await expect(page).toHaveTitle(`Week ${period(week.startsOn, week.endsOn)} · GO Field Guide`);
    await expect(page.getByRole("main")).toHaveCount(1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  });
}

test("week navigation matches the published weeks", async ({ page }) => {
  const week = latestWeek!;
  await page.goto(`weeks/${week.id}/`);
  const nav = page.getByRole("navigation", { name: "Week" });
  if (PUBLISHED_IDS.length === 1) {
    await expect(nav).toHaveCount(0);
  } else {
    await expect(nav.locator("a[rel=prev]")).toHaveCount(1);
    await expect(nav.locator("a[rel=next]")).toHaveCount(0);
  }
  // The latest week is not "older".
  await expect(page.getByText(/^Older briefing/)).toHaveCount(0);
});

test("an unknown week is a 404 inside the shell", async ({ page }) => {
  const response = await page.goto("weeks/2099-01-04/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(["Page not found"]);
  await expect(page.getByRole("main")).toHaveCount(1);
});
