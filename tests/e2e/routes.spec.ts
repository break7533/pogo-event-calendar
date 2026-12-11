// W7: every route known from content is prerendered and loads directly under the base path,
// like on GitHub Pages (scripts/pages-preview.ts): "/dir" redirects to "/dir/", unknown → 404.
import { expect, test } from "@playwright/test";
import { dataFile, ROUTES } from "./content.ts";

const BASE = "/pogo-event-calendar/";

for (const route of ROUTES) {
  test(`/${route} loads directly, with its data file`, async ({ page, request }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    const response = await page.goto(route === "" ? "" : `${route}/`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page).toHaveTitle(/ · GO Field Guide$/);
    expect(errors).toEqual([]);
    // Client-side navigation to this route fetches its prerendered data file.
    expect((await request.get(dataFile(route))).status()).toBe(200);
  });

  if (route !== "") {
    test(`/${route} without the trailing slash redirects once`, async ({ request }) => {
      const response = await request.get(route, { maxRedirects: 0 });
      expect(response.status()).toBe(301);
      expect(response.headers().location).toMatch(new RegExp(`${BASE}${route}/$`));
    });
  }
}

test("every internal link on every page points under the base path and resolves", async ({ page, request }) => {
  const targets = new Set<string>();
  for (const route of ROUTES) {
    await page.goto(route === "" ? "" : `${route}/`);
    const hrefs = await page.locator("a[href]").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
    for (const href of hrefs) {
      if (/^(https?:|mailto:|#)/.test(href)) continue;
      expect(href, `link on /${route}`).toMatch(new RegExp(`^${BASE}`));
      targets.add(href.replace(/[?#].*$/, ""));
    }
  }
  expect(targets.size).toBeGreaterThan(0);
  for (const target of targets) {
    const response = await request.get(target);
    expect(response.status(), target).toBe(200);
  }
});
